import './globals.css';
export const metadata={title:'صالون أصالة | نادي الولاء',description:'جمالك يستحق المكافأة',manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'أصالة'},icons:{apple:'/icon-192.png'}};
export const viewport={themeColor:'#704353',width:'device-width',initialScale:1};
export default function Layout({children}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}
