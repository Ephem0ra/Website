/** DOM controls reach the single R3F sheet runner without a global event bus. */
type Runner = () => void;
let current: Runner = () => {};

export const setSheetRunner = (fn: Runner): void => { current = fn; };
export const runSheet = (): void => { current(); };
