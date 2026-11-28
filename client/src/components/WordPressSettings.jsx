import React, { useState } from 'react';
import { 
  Globe, 
  Key, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Trash2, 
  Plus, 
  ExternalLink, 
  ShieldCheck, 
  Image as ImageIcon,
  Loader2,
  Info
} from 'lucide-react';

export default function WordPressSettings({ 
  sites, 
  settings, 
  onAddSite, 
  onTestConnection, 
  onSyncCategories, 
  onDeleteSite, 
  onSaveSettings 
}) {
  // New Site Form
  const [siteName, setSiteName] = useState('');
  const [wpUrl, setWpUrl] = useState('');
  const [username, setUsername] = useState('');
  const [appPassword, setAppPassword] = useState('');

  // Statuses
  const [isTestingWp, setIsTestingWp] = useState(false);
  const [isSavingSite, setIsSavingSite] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [siteError, setSiteError] = useState(null);

  // Syncing site ID
  const [syncingSiteId, setSyncingSiteId] = useState(null);

  // API Keys state
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [pexelsApiKey, setPexelsApiKey] = useState('');
  const [isSavingKeys, setIsSavingKeys] = useState(false);
  const [keySuccess, setKeySuccess] = useState(false);
  const [keyError, setKeyError] = useState(null);

  // Test Connection before saving
  const handleTestConnection = async () => {
    if (!wpUrl.trim() || !username.trim() || !appPassword.trim()) {
      setSiteError('WordPress URL, Username, and Application Password are required to test.');
      return;
    }

    setSiteError(null);
    setTestResult(null);
    setIsTestingWp(true);

    try {
      const res = await onTestConnection({
        wpUrl: wpUrl.trim(),
        username: username.trim(),
        appPassword: appPassword.trim()
      });
      setTestResult(res);
    } catch (err) {
      setSiteError(err.response?.data?.error || err.message);
    } finally {
      setIsTestingWp(false);
    }
  };

  // Add & Save Site
  const handleSaveSite = async (e) => {
    e.preventDefault();
    if (!siteName.trim() || !wpUrl.trim() || !username.trim() || !appPassword.trim()) {
      setSiteError('All site fields are required.');
      return;
    }

    setSiteError(null);
    setIsSavingSite(true);

    try {
      await onAddSite({
        name: siteName.trim(),
        wpUrl: wpUrl.trim(),
        username: username.trim(),
        appPassword: appPassword.trim()
      });
      setSiteName('');
      setWpUrl('');
      setUsername('');
      setAppPassword('');
      setTestResult(null);
    } catch (err) {
      setSiteError(err.response?.data?.error || err.message);
    } finally {
      setIsSavingSite(false);
    }
  };

  // Sync categories for existing site
  const handleSyncSite = async (siteId) => {
    setSyncingSiteId(siteId);
    try {
      await onSyncCategories(siteId);
    } finally {
      setSyncingSiteId(null);
    }
  };

  // Save API Keys
  const handleSaveApiKeys = async (e) => {
    e.preventDefault();
    setIsSavingKeys(true);
    setKeyError(null);
    setKeySuccess(false);

    try {
      await onSaveSettings({
        geminiApiKey: geminiApiKey.trim() || undefined,
        pexelsApiKey: pexelsApiKey.trim() || undefined
      });
      setGeminiApiKey('');
      setPexelsApiKey('');
      setKeySuccess(true);
      setTimeout(() => setKeySuccess(false), 4000);
    } catch (err) {
      setKeyError(err.message || 'Failed to save API keys');
    } finally {
      setIsSavingKeys(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">WordPress Sites & API Credentials</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Connect target WordPress sites with Application Passwords, sync category taxonomies, and manage your AI API keys.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Connect WordPress Site Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                <Globe className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Connect New WordPress Site</h3>
                <p className="text-[11px] text-slate-500">Requires WordPress 5.6+ REST API with Application Passwords</p>
              </div>
            </div>

            {siteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="break-all">{siteError}</span>
              </div>
            )}

            {testResult && (
              <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Connection Verified Successfully!</span>
                </div>
                <p className="text-teal-800">{testResult.message}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-semibold text-teal-900">Categories Synced:</span>
                  <div className="flex flex-wrap gap-1">
                    {testResult.categories?.slice(0, 4).map(c => (
                      <span key={c.id} className="bg-white/80 px-1.5 py-0.5 rounded text-[10px] text-teal-800 border border-teal-200">
                        {c.name}
                      </span>
                    ))}
                    {(testResult.categories?.length || 0) > 4 && (
                      <span className="text-[10px] text-teal-700 font-semibold">
                        +{testResult.categories.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveSite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Site Name (Label)
                </label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. My Tech Blog"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  WordPress Website URL
                </label>
                <input
                  type="url"
                  value={wpUrl}
                  onChange={(e) => setWpUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    WordPress Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin or author"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Application Password
                  </label>
                  <input
                    type="password"
                    value={appPassword}
                    onChange={(e) => setAppPassword(e.target.value)}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                  />
                </div>
              </div>

              {/* Application Password instructions */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5 text-[11px] text-slate-600">
                <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <span>How to generate an Application Password in WordPress:</span>
                  <p className="text-slate-500 mt-0.5">
                    Go to <strong>WP Admin &gt; Users &gt; Profile</strong>, scroll down to <strong>Application Passwords</strong>, name it "wp-autoflow", and click "Add New Application Password". Passwords are AES-256 encrypted at rest.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTestingWp}
                  className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isTestingWp ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                  )}
                  <span>Test & Sync Categories</span>
                </button>

                <button
                  type="submit"
                  disabled={isSavingSite}
                  className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-xl transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSavingSite ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Save WordPress Site</span>
                </button>
              </div>
            </form>
          </div>

          {/* Connected Sites List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
              Connected Sites ({sites.length})
            </h3>
            {sites.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-400">
                No WordPress sites connected yet. Use the form above to connect your first site.
              </div>
            ) : (
              sites.map(site => (
                <div
                  key={site._id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{site.name}</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    </div>
                    <p className="text-xs font-mono text-slate-500">{site.wpUrl}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-slate-400">User: <strong>{site.username}</strong></span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[11px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                        {site.categories?.length || 0} Categories Synced
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSyncSite(site._id)}
                      disabled={syncingSiteId === site._id}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 bg-slate-50 hover:bg-teal-50 border border-slate-200 rounded-xl transition flex items-center gap-1.5"
                      title="Sync Categories"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingSiteId === site._id ? 'animate-spin text-teal-600' : 'text-slate-500'}`} />
                      <span>Sync</span>
                    </button>

                    <button
                      onClick={() => onDeleteSite(site._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-transparent hover:border-rose-100"
                      title="Delete Site"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: AI & Media API Keys (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                <Sparkles className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">AI & Image API Keys</h3>
                <p className="text-[11px] text-slate-500">Gemini 2.5 Flash content generation & Pexels photos</p>
              </div>
            </div>

            {keySuccess && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>API configuration saved and encrypted successfully!</span>
              </div>
            )}

            {keyError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{keyError}</span>
              </div>
            )}

            <form onSubmit={handleSaveApiKeys} className="space-y-4">
              
              {/* Gemini API Key */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                    Gemini API Key
                  </label>
                  {settings?.hasGeminiKey ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active: {settings.geminiPreview}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      Mock Mode Active
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder={settings?.hasGeminiKey ? 'Leave blank to keep existing key...' : 'AIzaSy...'}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                />
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                  <span>Powered by <strong>gemini-2.5-flash</strong></span>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-700 hover:underline flex items-center gap-0.5"
                  >
                    <span>Get Free Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Pexels API Key */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-teal-600" />
                    Pexels API Key (Optional)
                  </label>
                  {settings?.hasPexelsKey ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active: {settings.pexelsPreview}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">
                      Unsplash Fallback
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={pexelsApiKey}
                  onChange={(e) => setPexelsApiKey(e.target.value)}
                  placeholder={settings?.hasPexelsKey ? 'Leave blank to keep existing key...' : 'Optional stock photo key...'}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                />
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                  <span>Auto-fetches featured landscape photos</span>
                  <a
                    href="https://www.pexels.com/api/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-700 hover:underline flex items-center gap-0.5"
                  >
                    <span>Pexels API Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSavingKeys}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSavingKeys ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Key className="w-4 h-4 text-teal-400" />
                  )}
                  <span>Save API Configuration</span>
                </button>
              </div>

            </form>
          </div>

          {/* Security Card */}
          <div className="bg-slate-100/60 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>AES-256-CBC Encryption Protocol</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              All WordPress Application Passwords and API tokens are encrypted in MongoDB at rest using Node's native crypto module. Keys are never logged or exposed over unauthenticated endpoints.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
