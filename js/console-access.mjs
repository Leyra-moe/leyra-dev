const staff = new Set(['Owner', 'Developer']);

export function canOpenConsole(state, viewer, verifiedViewer, verified) {
  return Boolean(verified && viewer && viewer === verifiedViewer &&
    state?.session === true && !state.suspended && staff.has(state.role));
}
