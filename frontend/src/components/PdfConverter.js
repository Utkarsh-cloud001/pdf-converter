import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Download, FileText, Eye, Loader2, CheckCircle, AlertCircle, LogOut, LogIn, History } from 'lucide-react';

const PdfConverter = () => {
  const { user, token, logout } = useAuth();

  const [formData, setFormData] = useState({
    filename: 'document',
    text: `Welcome to our Text to PDF Converter!

This is a sample text that demonstrates how your content will appear in the PDF document. You can:

• Write multiple paragraphs
• Include line breaks
• Add special characters and symbols
• Use different formatting styles

Simply replace this text with your own content and click the "Generate PDF" button below to create your downloadable PDF document.

Thank you for using our converter!`,
    fontSize: 12,
    pageSize: 'A4',
    orientation: 'portrait',
    margin: 'normal'
  });

  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const showStatus = (message, type) => {
    setStatus({ message, type });
    setTimeout(() => setStatus({ message: '', type: '' }), 5000);
  };

  const handlePreview = () => {
    if (!formData.text.trim()) {
      showStatus('Please enter some text to preview', 'error');
      return;
    }
    setShowPreview(!showPreview);
  };

  const generatePDF = async () => {
    if (!formData.text.trim()) {
      showStatus('Please enter some text to convert', 'error');
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      // Get the PDF as a blob
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${formData.filename}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      window.URL.revokeObjectURL(url);
      
      showStatus(`PDF "${formData.filename}.pdf" generated successfully!`, 'success');
    } catch (error) {
      console.error('Error generating PDF:', error);
      showStatus('Error generating PDF. Please make sure the server is running.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-white/20">
          {/* User Header */}
          <div className="flex items-center justify-between mb-6 p-4 bg-blue-50 rounded-xl">
            {user && token ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-lg">
                      {user.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Welcome back, {user.username}!</p>
                    <p className="text-sm text-gray-600">{user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    to="/history"
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    <History className="w-4 h-4" />
                    History
                  </Link>
                  <button
                    onClick={logout}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                    <FileText className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Welcome, Guest!</p>
                    <p className="text-sm text-gray-600">Sign in to save your conversion history</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    to="/login"
                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <FileText className="w-10 h-10 text-blue-600" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Text to PDF Converter
              </h1>
            </div>
            <p className="text-gray-600 text-lg">Convert your text into professional PDF documents instantly</p>
          </div>

          {/* Filename Input */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              📝 PDF Filename:
            </label>
            <input
              type="text"
              name="filename"
              value={formData.filename}
              onChange={handleInputChange}
              placeholder="Enter filename (without .pdf extension)"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-300 text-lg"
            />
          </div>

          {/* Text Input */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              ✍️ Enter your text:
            </label>
            <textarea
              name="text"
              value={formData.text}
              onChange={handleInputChange}
              placeholder="Type or paste your text here..."
              rows={12}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-300 resize-y text-lg leading-relaxed"
            />
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📏 Font Size:
              </label>
              <select
                name="fontSize"
                value={formData.fontSize}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value={10}>10pt</option>
                <option value={12}>12pt</option>
                <option value={14}>14pt</option>
                <option value={16}>16pt</option>
                <option value={18}>18pt</option>
                <option value={20}>20pt</option>
              </select>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📋 Page Size:
              </label>
              <select
                name="pageSize"
                value={formData.pageSize}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="Legal">Legal</option>
                <option value="A3">A3</option>
              </select>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                🔄 Orientation:
              </label>
              <select
                name="orientation"
                value={formData.orientation}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📐 Margins:
              </label>
              <select
                name="margin"
                value={formData.margin}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="small">Small (0.5in)</option>
                <option value="normal">Normal (1in)</option>
                <option value="large">Large (1.5in)</option>
              </select>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
            <button
              onClick={generatePDF}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:transform-none"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              {loading ? 'Generating...' : 'Generate PDF'}
            </button>

            <button
              onClick={handlePreview}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-pink-500 to-red-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
            >
              <Eye className="w-5 h-5" />
              {showPreview ? 'Hide Preview' : 'Preview'}
            </button>
          </div>

          {/* Status */}
          {status.message && (
            <div className={`p-4 rounded-xl mb-6 flex items-center gap-2 ${
              status.type === 'success' 
                ? 'bg-green-100 text-green-800 border border-green-200' 
                : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
              {status.type === 'success' ? (
                <CheckCircle className="w-5 h-5" />
              ) : (
                <AlertCircle className="w-5 h-5" />
              )}
              {status.message}
            </div>
          )}

          {/* Preview */}
          {showPreview && formData.text.trim() && (
            <div className="mt-6 p-6 bg-gray-50 rounded-xl border-2 border-gray-200">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Document Preview:
              </h3>
              <div 
                className="bg-white p-6 rounded-lg border shadow-inner font-serif leading-relaxed whitespace-pre-wrap"
                style={{ fontSize: `${formData.fontSize}px` }}
              >
                {formData.text}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfConverter;