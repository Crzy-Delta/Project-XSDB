using System.Runtime.InteropServices;

namespace XboxDashboard.Services;


public sealed class ControllerService : IDisposable
{
    private const ushort DpadUp = 0x0001;
    private const ushort DpadDown = 0x0002;
    private const ushort DpadLeft = 0x0004;
    private const ushort DpadRight = 0x0008;
    private const ushort StartButton = 0x0010;
    private const ushort BackButton = 0x0020;
    private const ushort LeftThumb = 0x0040;
    private const ushort RightThumb = 0x0080;
    private const ushort LeftShoulder = 0x0100;
    private const ushort RightShoulder = 0x0200;
    private const ushort Guide = 0x0400;
    private const ushort A = 0x1000;
    private const ushort B = 0x2000;
    private const ushort X = 0x4000;
    private const ushort Y = 0x8000;

    private const uint ErrorSuccess = 0;
    private const uint NoController = uint.MaxValue;

    [StructLayout(LayoutKind.Sequential)]
    private struct XInputState
    {
        public uint PacketNumber;
        public XInputGamepad Gamepad;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct XInputGamepad
    {
        public ushort Buttons;
        public byte LeftTrigger;
        public byte RightTrigger;
        public short LeftX;
        public short LeftY;
        public short RightX;
        public short RightY;
    }

    [UnmanagedFunctionPointer(CallingConvention.Winapi)]
    private delegate uint XInputGetStateExDelegate(
        uint userIndex,
        out XInputState state);

    [DllImport("xinput1_4.dll", EntryPoint = "XInputGetState")]
    private static extern uint XInputGetState(
        uint userIndex,
        out XInputState state);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr LoadLibrary(string fileName);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr GetProcAddress(
        IntPtr module,
        IntPtr ordinal);

    [DllImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool FreeLibrary(IntPtr module);

    private sealed class RepeatState
    {
        public bool WasDown { get; set; }
        public DateTime NextRepeat { get; set; }
    }

    private readonly object _sync = new();
    private readonly Dictionary<string, RepeatState> _repeatStates =
        new(StringComparer.OrdinalIgnoreCase);

    private CancellationTokenSource? _cts;
    private Task? _loop;
    private ushort _previousButtons;
    private bool _connected;
    private uint _activeController = NoController;
    private IntPtr _xInputModule;
    private XInputGetStateExDelegate? _getStateEx;

    public int Deadzone { get; set; } = 16000;
    public int RepeatMilliseconds { get; set; } = 125;
    public int InitialRepeatDelayMilliseconds { get; set; } = 300;
    public int TriggerRepeatMilliseconds { get; set; } = 220;

    public event Action<string>? ButtonPressed;
    public event Action<bool>? ConnectionChanged;

    public bool IsRunning => _loop is { IsCompleted: false };
    public bool IsConnected => _connected;
    public int ActiveControllerIndex =>
        _activeController == NoController ? -1 : (int)_activeController;

    public ControllerService()
    {
        TryLoadExtendedXInput();
    }

    public void Start()
    {
        lock (_sync)
        {
            if (IsRunning)
                return;

            _cts = new CancellationTokenSource();
            _loop = Task.Run(() => PollLoopAsync(_cts.Token));
        }
    }

    private async Task PollLoopAsync(CancellationToken cancellationToken)
    {
        while (!cancellationToken.IsCancellationRequested)
        {
            try
            {
                bool found = TryGetActiveState(
                    out uint controllerIndex,
                    out XInputState state);

                if (!found)
                {
                    if (_activeController != NoController)
                    {
                        _activeController = NoController;
                        ResetInputState();
                    }

                    UpdateConnection(false);
                }
                else
                {
                    if (_activeController != controllerIndex)
                    {
                        _activeController = controllerIndex;
                        ResetInputState();
                    }

                    UpdateConnection(true);
                    ProcessState(state);
                }
            }
            catch
            {
                // A transient XInput error should never terminate controller input.
                _activeController = NoController;
                ResetInputState();
                UpdateConnection(false);
            }

            try
            {
                await Task.Delay(16, cancellationToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    private bool TryGetActiveState(
        out uint controllerIndex,
        out XInputState state)
    {
        // Prefer the controller already in use so reconnecting another pad does
        // not unexpectedly steal focus.
        if (_activeController != NoController &&
            GetState(_activeController, out state) == ErrorSuccess)
        {
            controllerIndex = _activeController;
            return true;
        }

        for (uint index = 0; index < 4; index++)
        {
            if (GetState(index, out state) == ErrorSuccess)
            {
                controllerIndex = index;
                return true;
            }
        }

        controllerIndex = NoController;
        state = default;
        return false;
    }

    private void ProcessState(XInputState state)
    {
        ushort current = state.Gamepad.Buttons;

        CheckEdgeButton(current, A, "A");
        CheckEdgeButton(current, B, "B");
        CheckEdgeButton(current, X, "X");
        CheckEdgeButton(current, Y, "Y");
        CheckEdgeButton(current, StartButton, "START");
        CheckEdgeButton(current, BackButton, "BACK");
        CheckEdgeButton(current, LeftShoulder, "LB");
        CheckEdgeButton(current, RightShoulder, "RB");
        CheckEdgeButton(current, LeftThumb, "LSTICK");
        CheckEdgeButton(current, RightThumb, "RSTICK");
        CheckEdgeButton(current, Guide, "GUIDE");

        CheckRepeatDigital(current, DpadUp, "UP");
        CheckRepeatDigital(current, DpadDown, "DOWN");
        CheckRepeatDigital(current, DpadLeft, "LEFT");
        CheckRepeatDigital(current, DpadRight, "RIGHT");

        CheckLeftStick(state.Gamepad.LeftX, state.Gamepad.LeftY);

        CheckRepeatBoolean(
            state.Gamepad.LeftTrigger >= 150,
            "LT",
            TriggerRepeatMilliseconds);

        CheckRepeatBoolean(
            state.Gamepad.RightTrigger >= 150,
            "RT",
            TriggerRepeatMilliseconds);

        _previousButtons = current;
    }

    private void UpdateConnection(bool connected)
    {
        if (_connected == connected)
            return;

        _connected = connected;
        ConnectionChanged?.Invoke(connected);
    }

    private uint GetState(uint index, out XInputState state)
    {
        if (_getStateEx is not null)
        {
            try
            {
                return _getStateEx(index, out state);
            }
            catch
            {
                _getStateEx = null;
            }
        }

        return XInputGetState(index, out state);
    }

    private void CheckEdgeButton(
        ushort current,
        ushort mask,
        string name)
    {
        bool down = (current & mask) != 0;
        bool wasDown = (_previousButtons & mask) != 0;

        if (down && !wasDown)
            ButtonPressed?.Invoke(name);
    }

    private void CheckRepeatDigital(
        ushort current,
        ushort mask,
        string name)
    {
        CheckRepeatBoolean(
            (current & mask) != 0,
            $"DPAD_{name}",
            RepeatMilliseconds,
            name);
    }

    private void CheckLeftStick(short x, short y)
    {
        int deadzone = Math.Clamp(Deadzone, 6000, 30000);
        int absX = Math.Abs((int)x);
        int absY = Math.Abs((int)y);
        string? activeDirection = null;

        if (absX >= deadzone || absY >= deadzone)
        {
            if (absX > absY * 1.15)
                activeDirection = x > 0 ? "RIGHT" : "LEFT";
            else if (absY > absX * 1.15)
                activeDirection = y > 0 ? "UP" : "DOWN";
            else if (absY >= absX)
                activeDirection = y > 0 ? "UP" : "DOWN";
            else
                activeDirection = x > 0 ? "RIGHT" : "LEFT";
        }

        foreach (string direction in new[] { "UP", "DOWN", "LEFT", "RIGHT" })
        {
            CheckRepeatBoolean(
                activeDirection == direction,
                $"STICK_{direction}",
                RepeatMilliseconds,
                direction);
        }
    }

    private void CheckRepeatBoolean(
        bool down,
        string stateKey,
        int repeatMs,
        string? eventName = null)
    {
        eventName ??= stateKey;

        if (!_repeatStates.TryGetValue(stateKey, out RepeatState? state))
        {
            state = new RepeatState();
            _repeatStates[stateKey] = state;
        }

        DateTime now = DateTime.UtcNow;

        if (!down)
        {
            state.WasDown = false;
            state.NextRepeat = default;
            return;
        }

        if (!state.WasDown)
        {
            state.WasDown = true;
            state.NextRepeat = now.AddMilliseconds(
                Math.Clamp(InitialRepeatDelayMilliseconds, 180, 800));

            ButtonPressed?.Invoke(eventName);
            return;
        }

        if (state.NextRepeat != default && now >= state.NextRepeat)
        {
            ButtonPressed?.Invoke(eventName);
            state.NextRepeat = now.AddMilliseconds(
                Math.Clamp(repeatMs, 70, 500));
        }
    }

    private void TryLoadExtendedXInput()
    {
        try
        {
            _xInputModule = LoadLibrary("xinput1_4.dll");

            if (_xInputModule == IntPtr.Zero)
                return;

            // Ordinal 100 is XInputGetStateEx and exposes the Guide button on
            // Windows versions/drivers where Microsoft provides it.
            IntPtr address = GetProcAddress(
                _xInputModule,
                (IntPtr)100);

            if (address == IntPtr.Zero)
                return;

            _getStateEx =
                Marshal.GetDelegateForFunctionPointer<XInputGetStateExDelegate>(
                    address);
        }
        catch
        {
            _getStateEx = null;
        }
    }

    private void ResetInputState()
    {
        _previousButtons = 0;
        _repeatStates.Clear();
    }

    public void Stop()
    {
        lock (_sync)
        {
            _cts?.Cancel();
            _cts?.Dispose();
            _cts = null;
            _loop = null;
            _activeController = NoController;
            ResetInputState();
            UpdateConnection(false);
        }
    }

    public void Dispose()
    {
        Stop();

        if (_xInputModule != IntPtr.Zero)
        {
            try
            {
                FreeLibrary(_xInputModule);
            }
            catch
            {
            }

            _xInputModule = IntPtr.Zero;
            _getStateEx = null;
        }
    }
}
