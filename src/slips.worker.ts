import { readSlips } from "./slips";
self.onmessage = ({ data }: MessageEvent<ImageData>) =>
  self.postMessage(readSlips(data));
