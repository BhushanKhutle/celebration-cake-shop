import { createSlice } from '@reduxjs/toolkit';
const themeSlice = createSlice({
  name: 'theme',
  initialState: { mode: 'light' },
  reducers: {
    toggleTheme: (s) => { s.mode = s.mode === 'light' ? 'dark' : 'light'; },
    setTheme: (s, a) => { s.mode = a.payload; }
  }
});
export const { toggleTheme, setTheme } = themeSlice.actions;
export default themeSlice.reducer;
