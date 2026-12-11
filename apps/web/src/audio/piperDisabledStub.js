const unavailable = () => {
  throw new Error('Piper TTS is excluded from application builds.');
};

export const download = unavailable;
export async function stored() { return []; }
export async function flush() {}

export class TtsSession {
  constructor() { unavailable(); }
}
