import "./globals.css";
export const metadata={
  title:"Новогодний стол · 2027",
  description:"Выбирайте праздничные блюда и собирайте общее меню вместе с друзьями.",
  robots:{index:false,follow:false},
  referrer:"no-referrer",
  icons:{icon:"/favicon.svg"},
};
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="ru"><body>{children}</body></html>;
}
