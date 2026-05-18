import type { Platform } from "@/entities/Platform";
import useData from "./useData";

const usePlatforms = () => useData<Platform>("/platforms");

export default usePlatforms;
