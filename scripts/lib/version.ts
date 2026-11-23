// The bundle build replaces __MANDATE_VERSION__ with the contents of VERSION; from source it is undefined and the VERSION file is read.
declare const __MANDATE_VERSION__: string | undefined;
export const EMBEDDED_VERSION: string | null = typeof __MANDATE_VERSION__ === "string" ? __MANDATE_VERSION__ : null;
