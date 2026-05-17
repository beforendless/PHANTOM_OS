import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("phantomDesktop", {
  platform: process.platform,
});
