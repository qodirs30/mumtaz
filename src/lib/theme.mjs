const key = 'mumtaz.theme';
export const startupScript = `(()=>{let theme='pink-sky';try{if(localStorage.getItem('${key}')==='forest')theme='forest'}catch{}document.documentElement.dataset.theme=theme})()`;

export function saveTheme(theme, storage) {
  storage.setItem(key, theme);
}
