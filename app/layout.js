import './globals.css'

export const metadata = {
  title: 'Port Forwarding Tool',
  description: 'Powerful port forwarding and checking tool with real-time updates',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}