import React, { useState } from 'react';

interface WebsiteCredentials {
  username?: string;
  password?: string;
  sso_username?: string;  // Added SSO username
  sso_password?: string;  // Added SSO password
  api_key?: string;
  additional_headers?: Record<string, string>;
}

interface BICTestConfig {
  website_url: string;
  credentials?: WebsiteCredentials;
  test_types: string[];
  timeout: number;
  browser: string;
  headless: boolean;
}

interface TestConfigFormProps {
  onSubmit: (config: BICTestConfig, runName?: string) => void;
  isSubmitting: boolean;
}

const TestConfigForm: React.FC<TestConfigFormProps> = ({ onSubmit, isSubmitting }) => {
  const [config, setConfig] = useState<BICTestConfig>({
    website_url: 'https://example.com',
    credentials: {
      username: '',
      password: '',
      sso_username: '',  // Added SSO credentials
      sso_password: '',  // Added SSO credentials
    },
    test_types: ['login', 'navigation', 'performance', 'accessibility', 'security'],
    timeout: 30000,
    browser: 'chromium',
    headless: true,
  });
  
  const [runName, setRunName] = useState('');
  const [showCredentials, setShowCredentials] = useState(true); // Default to true

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Always send credentials object, but clear it if checkbox is unchecked
    const submitConfig = {
      ...config,
      credentials: showCredentials ? {
        username: config.credentials?.username || '',
        password: config.credentials?.password || '',
        sso_username: config.credentials?.sso_username || '',
        sso_password: config.credentials?.sso_password || ''
      } : {
        username: '',
        password: '',
        sso_username: '',
        sso_password: ''
      }
    };
    
    console.log('Credentials checkbox checked:', showCredentials);
    console.log('Submitting config:', JSON.stringify(submitConfig, null, 2));
    console.log('Regular Username:', submitConfig.credentials?.username);
    console.log('Regular Password:', submitConfig.credentials?.password ? 'PROVIDED' : 'NOT PROVIDED');
    console.log('SSO Username:', submitConfig.credentials?.sso_username);
    console.log('SSO Password:', submitConfig.credentials?.sso_password ? 'PROVIDED' : 'NOT PROVIDED');
    
    onSubmit(submitConfig, runName || undefined);
  };

  const updateCredentials = (field: keyof WebsiteCredentials, value: string) => {
    setConfig(prev => ({
      ...prev,
      credentials: {
        ...prev.credentials,
        [field]: value
      }
    }));
  };

  const toggleTestType = (testType: string) => {
    setConfig(prev => ({
      ...prev,
      test_types: prev.test_types.includes(testType)
        ? prev.test_types.filter(t => t !== testType)
        : [...prev.test_types, testType]
    }));
  };

  const availableTestTypes = [
    { key: 'login', label: 'Login Functionality' },
    { key: 'navigation', label: 'Navigation & Links' },
    { key: 'performance', label: 'Performance Check' },
    { key: 'accessibility', label: 'Accessibility Basics' },
    { key: 'security', label: 'Security Headers' },
    { key: 'responsive', label: 'Responsive Design' }
  ];

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        🌐 Website BIC Configuration
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Run Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Test Run Name (Optional)
          </label>
          <input
            type="text"
            value={runName}
            onChange={(e) => setRunName(e.target.value)}
            placeholder="My Website BIC Test"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Website URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Website URL *
          </label>
          <input
            type="url"
            value={config.website_url}
            onChange={(e) => setConfig(prev => ({ ...prev, website_url: e.target.value }))}
            required
            placeholder="https://example.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Credentials Toggle */}
        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={showCredentials}
              onChange={(e) => {
                const checked = e.target.checked;
                setShowCredentials(checked);
                // Clear credentials when unchecking
                if (!checked) {
                  setConfig(prev => ({
                    ...prev,
                    credentials: {
                      username: '',
                      password: '',
                      sso_username: '',
                      sso_password: '',
                    }
                  }));
                }
              }}
              className="mr-2"
            />
            <span className="text-sm font-medium text-gray-700">
              Include login credentials for authentication testing
            </span>
          </label>
        </div>

        {/* Credentials Section */}
        {showCredentials && (
          <div className="bg-gray-50 p-4 rounded-md space-y-4">
            <h3 className="text-sm font-medium text-gray-700">Login Credentials</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Username/Email</label>
                <input
                  type="text"
                  value={config.credentials?.username || ''}
                  onChange={(e) => updateCredentials('username', e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-600 mb-1">Password</label>
                <input
                  type="password"
                  value={config.credentials?.password || ''}
                  onChange={(e) => updateCredentials('password', e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* SSO Credentials */}
            <div className="border-t border-gray-200 pt-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">SSO Credentials (Optional)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">SSO Username/Email</label>
                  <input
                    type="text"
                    value={config.credentials?.sso_username || ''}
                    onChange={(e) => updateCredentials('sso_username', e.target.value)}
                    placeholder="sso.user@company.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm text-gray-600 mb-1">SSO Password</label>
                  <input
                    type="password"
                    value={config.credentials?.sso_password || ''}
                    onChange={(e) => updateCredentials('sso_password', e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                For testing Single Sign-On (SSO) functionality. Leave empty if not applicable.
              </p>
            </div>
          </div>
        )}

        {/* Test Types */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Test Types to Run
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {availableTestTypes.map(({ key, label }) => (
              <label key={key} className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.test_types.includes(key)}
                  onChange={() => toggleTestType(key)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Browser Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Browser
            </label>
            <select
              value={config.browser}
              onChange={(e) => setConfig(prev => ({ ...prev, browser: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="chromium">Chromium</option>
              <option value="firefox">Firefox</option>
              <option value="webkit">WebKit (Safari)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Timeout (ms)
            </label>
            <input
              type="number"
              value={config.timeout}
              onChange={(e) => setConfig(prev => ({ ...prev, timeout: parseInt(e.target.value) }))}
              min="5000"
              max="120000"
              step="1000"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={config.headless}
                onChange={(e) => setConfig(prev => ({ ...prev, headless: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Headless Mode</span>
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-lg font-semibold transition-colors"
          >
            {isSubmitting ? '🔄 Starting BIC Tests...' : '🚀 Start Website BIC Check'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TestConfigForm;