import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import GroceryAssistant from '@/components/ai/GroceryAssistant';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <GroceryAssistant />
    </div>
  );
}
