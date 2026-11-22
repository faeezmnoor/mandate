// The bundle build replaces __STANDARD_VERSION__ with the contents of VERSION; from source it is undefined and the VERSION file is read.
declare const __STANDARD_VERSION__: string | undefined;
export const EMBEDDED_VERSION: string | null = typeof __STANDARD_VERSION__ === "string" ? __STANDARD_VERSION__ : null;
