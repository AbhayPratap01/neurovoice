import { useCallback, useEffect, useRef, useState } from "react";

const MICROPHONE_ERRORS = {
  NotAllowedError:
    "Microphone access is blocked. Allow it in your browser settings, or upload a file.",
  NotFoundError: "No microphone was found. Connect one, or upload a file.",
  NotReadableError: "Another app is using your microphone. Close it and try again.",
};

/**
 * Records from the microphone and stops by itself after `maxSeconds`.
 * `onRecorded` gets the audio file; `onError` gets a message to show.
 */
export function useRecorder({ minSeconds, maxSeconds, onRecorded, onError }) {
  const [stream, setStream] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const isRecording = stream !== null;

  const stop = useCallback(() => {
    clearInterval(timerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  // Turn the microphone off when the user leaves the page mid-recording.
  useEffect(
    () => () => {
      clearInterval(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") {
        recorder.onstop = null;
        recorder.stop();
        recorder.stream.getTracks().forEach((track) => track.stop());
      }
    },
    []
  );

  const start = async () => {
    try {
      // Browser voice filters would change the features we measure, so turn them off.
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const recorder = new MediaRecorder(microphone);
      const chunks = [];
      const startedAt = performance.now();
      const elapsed = () => (performance.now() - startedAt) / 1000;

      recorder.ondataavailable = ({ data }) => chunks.push(data);
      recorder.onstop = () => {
        microphone.getTracks().forEach((track) => track.stop());
        setStream(null);

        if (elapsed() < minSeconds) {
          onError(`That was too short. Record for at least ${minSeconds} seconds.`);
          return;
        }
        onRecorded(new File(chunks, "recording.webm", { type: recorder.mimeType }));
      };

      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setStream(microphone);

      timerRef.current = setInterval(() => {
        setSeconds(Math.min(elapsed(), maxSeconds));
        if (elapsed() >= maxSeconds) stop();
      }, 50);
    } catch (error) {
      onError(
        MICROPHONE_ERRORS[error.name] ?? "The microphone could not be used. Try uploading a file."
      );
    }
  };

  return { stream, seconds, isRecording, start, stop };
}
