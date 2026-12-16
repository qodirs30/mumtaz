const key = 'mumtaz.theme';
export const startupScript = `(()=>{let theme='pink-sky';try{const saved=localStorage.getItem('${key}');if(saved==='forest'||saved==='gold')theme=saved}catch{}document.documentElement.dataset.theme=theme})()`;

export function saveTheme(theme, storage) {
  storage.setItem(key, theme);
}
