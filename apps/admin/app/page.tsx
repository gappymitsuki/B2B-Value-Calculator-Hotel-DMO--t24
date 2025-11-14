// Admin App Homepage
// 管理画面ホームページ

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Gappy Admin Dashboard
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          Internal tools for PMF analysis, partner value calculation, and sales insights.
        </p>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Available Tools
          </h2>

          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="font-semibold text-gray-900 mb-1">
                B2B Value Calculator
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                Calculate cost savings, booking value, and suggested MRR for hotel/DMO partners.
              </p>
              <p className="text-xs text-gray-500">
                URL: <code>/b2b-value-calculator/[partnerId]</code>
              </p>
            </div>

            <div className="border-l-4 border-gray-300 pl-4 opacity-50">
              <h3 className="font-semibold text-gray-900 mb-1">
                Partner Analytics (Coming Soon)
              </h3>
              <p className="text-sm text-gray-600">
                Compare performance across all partners.
              </p>
            </div>

            <div className="border-l-4 border-gray-300 pl-4 opacity-50">
              <h3 className="font-semibold text-gray-900 mb-1">
                Usage Reports (Coming Soon)
              </h3>
              <p className="text-sm text-gray-600">
                Detailed activity and engagement reports.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-sm text-gray-500">
          <p>
            <strong>Quick Start:</strong>
          </p>
          <ol className="list-decimal list-inside space-y-1 mt-2">
            <li>Ensure partner value configurations are set up in the database</li>
            <li>Navigate to <code>/b2b-value-calculator/[partnerId]</code></li>
            <li>View comprehensive value analysis and pricing suggestions</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
