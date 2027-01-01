"use client";
import { useSyncExternalStore } from "react";
import { sound } from "@/lib/audio.ts";
import { player } from "@/lib/player.ts";
import { store } from "@/lib/store.ts";

export const useStore = () => useSyncExternalStore(store.subscribe, store.get, store.blank);
export const usePlayer = () => useSyncExternalStore(player.subscribe, player.get, player.idle);
export const useMusic = () => useSyncExternalStore(sound.subscribe, sound.playing, () => false);

/** False on the server, true in the browser. Guards anything that depends on today's date. */
export const useReady = () => useSyncExternalStore(() => () => {}, () => true, () => false);
