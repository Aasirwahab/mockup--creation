/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      // Add your Supabase storage domain here
      // {
      //   protocol: "https",
      //   hostname: "your-project.supabase.co",
      // },
    ],
  },
};

module.exports = nextConfig;
