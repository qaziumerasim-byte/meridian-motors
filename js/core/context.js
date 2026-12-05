const React = window.React;

export const AppContext = React.createContext(null);

export function useApp() {
  const value = React.useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppContext');
  return value;
}
