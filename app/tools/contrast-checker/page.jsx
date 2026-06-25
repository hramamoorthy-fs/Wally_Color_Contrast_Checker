import ContrastCalculator from './ContrastCalculator';

export const metadata = {
  title: 'Contrast Ratio Checker | Free Accessibility Tools',
  description: 'Check foreground and background color contrast ratios, verify WCAG 2.2 compliance, and instantly generate passing color palettes.',
};

export default function ContrastCheckerPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fa] flex flex-col font-sans text-gray-900 py-6 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto w-full px-6 flex-none">
        <nav className="text-xs text-gray-500 mb-1 font-medium">
          Home &gt; Insights &gt; Free Tools &gt; <span className="text-gray-900">Contrast Ratio Checker</span>
        </nav>
      </div>
      
      {/* Client-side interactive component */}
      <div className="flex-1 min-h-0 flex flex-col">
        <ContrastCalculator />
      </div>
    </main>
  );
}