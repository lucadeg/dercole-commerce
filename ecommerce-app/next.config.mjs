/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  i18n: {
    locales: [
      'it','en','fr','de','es','pt','nl','pl','ro','el','sv','da','fi','no','cs','sk','hu','bg','hr','sl','et','lv','lt','mt','ga','tr','ru','uk','zh','ja','ko','ar','he','fa','hi','bn','th','vi','id','ms'
    ],
    defaultLocale: 'it'
  }
};
export default nextConfig;
