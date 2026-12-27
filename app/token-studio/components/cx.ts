type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Our class first, then yours. Base UI also takes a function of the part's state, so this does too. */
export function cx(own: string, className: string | undefined): string;
export function cx<State>(own: string, className: ClassName<State>): string | ((state: State) => string);
export function cx<State>(own: string, className: ClassName<State>) {
  const join = (yours?: string) => (yours ? `${own} ${yours}` : own);
  return typeof className === "function" ? (state: State) => join(className(state)) : join(className);
}
