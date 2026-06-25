import ContrastCalculator from './ContrastCalculator';

export const metadata = {
  title: 'Contrast Ratio Checker | Free Accessibility Tools',
  description: 'Check foreground and background color contrast ratios, verify WCAG 2.2 compliance, and instantly generate passing color palettes.',
};

export default function ContrastCheckerPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fa] py-10 font-sans text-gray-900">
      <div className="max-w-[1440px] mx-auto mb-6 px-6">
        <nav className="text-sm text-gray-500 mb-4 font-medium">
          Home &gt; Insights &gt; Free Tools &gt; <span className="text-gray-900">Contrast Ratio Checker</span>
        </nav>
      </div>
      
      {/* Client-side interactive component */}
      <ContrastCalculator />
    </main>
  );
}