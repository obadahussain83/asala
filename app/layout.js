import './globals.css';
export const metadata={title:'Enas Nails | نادي الولاء',description:'جمالك يستحق المكافأة',manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'Enas Nails'},icons:{icon:[{url:'/icon-192.png',type:'image/png',sizes:'192x192'}],apple:'/icon-192.png'}};
export const viewport={themeColor:'#704353',width:'device-width',initialScale:1};
export default function Layout({children}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}
