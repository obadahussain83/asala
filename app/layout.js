import './globals.css';
import './prive.css';
const title='Enas Nails | بطاقة الولاء الرقمية';
const description='جمالك يستحق المكافأة ♡ اجمعي ختماً مع كل زيارة إلى Enas Nails، وبعد 6 أختام احصلي على خصم 30%. بطاقتكِ الرقمية دائماً معكِ.';
const preview={url:'/social-photo.jpg',width:1200,height:630,alt:'Enas Nails — 6 visits, 30% off',type:'image/jpeg'};
export const metadata={
 metadataBase:new URL('https://asala-nails.vercel.app'),
 title,description,manifest:'/manifest.webmanifest',
 alternates:{canonical:'/'},
 openGraph:{title,description,url:'/',siteName:'Enas Nails',locale:'ar_PS',type:'website',images:[preview]},
 twitter:{card:'summary_large_image',title,description,images:[preview.url]},
 appleWebApp:{capable:true,title:'Enas Nails'},
 icons:{icon:[{url:'/icon-192.png',type:'image/png',sizes:'192x192'}],apple:'/icon-192.png'}
};
export const viewport={themeColor:'#704353',width:'device-width',initialScale:1,viewportFit:'cover'};
export default function Layout({children}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}
