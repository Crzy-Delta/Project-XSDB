const SOUND_FILES = {
    navigate: "./assets/sounds/navigate.wav",
    select: "./assets/sounds/select.wav",
    back: "./assets/sounds/back.wav",
    open: "./assets/sounds/open.wav",
    close: "./assets/sounds/close.wav",
    error: "./assets/sounds/error.wav"
};

const SOUND_VOLUME = {
    navigate: 0.65,
    select: 0.80,
    back: 0.75,
    open: 0.75,
    close: 0.70,
    error: 0.85
};

/*
    Usamos várias instâncias de cada som porque o usuário
    pode navegar rapidamente com D-pad / analógico.

    Se usássemos apenas um Audio por som, o áudio seria
    interrompido sempre que outro navigate fosse tocado.
*/
const SOUND_POOL_SIZE = 4;

const soundPools = {};
const soundPoolIndexes = {};

function createSoundPool(name, source) {
    const pool = [];

    for (let i = 0; i < SOUND_POOL_SIZE; i++) {
        const audio = new Audio(source);

        audio.preload = "auto";
        audio.volume = 1;

        pool.push(audio);
    }

    soundPools[name] = pool;
    soundPoolIndexes[name] = 0;
}

function initializeSounds() {
    for (const [name, source] of Object.entries(SOUND_FILES)) {
        createSoundPool(name, source);
    }
}

function playSound(name) {
    if (App.settings?.uiSounds === false)
        return;

    const pool = soundPools[name];

    if (!pool?.length)
        return;

    const index = soundPoolIndexes[name] ?? 0;
    const audio = pool[index];

    soundPoolIndexes[name] =
        (index + 1) % pool.length;

    const masterVolume =
        Number(App.settings?.uiVolume ?? 0.75);

    const soundVolume =
        Number(SOUND_VOLUME[name] ?? 1);

    audio.volume = Math.max(
        0,
        Math.min(
            1,
            masterVolume * soundVolume
        )
    );

    try {
        audio.pause();
        audio.currentTime = 0;

        const promise = audio.play();

        if (promise)
            promise.catch(() => {});
    }
    catch {
    }
}

function stopAllSounds() {
    for (const pool of Object.values(soundPools)) {
        for (const audio of pool) {
            try {
                audio.pause();
                audio.currentTime = 0;
            }
            catch {
            }
        }
    }
}

initializeSounds();