import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Upload, CheckCircle, AlertCircle } from 'lucide-react';

interface Video {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  status: 'uploaded' | 'processing' | 'completed' | 'error';
  script?: string;
  voiceover?: string;
  processedUrl?: string;
  error?: string;
  uploadDate?: string;
}

interface SimpleVideoUploadProps {
  onVideoUploaded: (video: Video) => void;
}

const SimpleVideoUpload: React.FC<SimpleVideoUploadProps> = ({ onVideoUploaded }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      setUploadStatus('error');
      alert('Please select a video file');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus('uploading');

    const formData = new FormData();
    formData.append('video', file);

    try {
      const response = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        },
      });

      if (response.data.success) {
        setUploadStatus('success');
        onVideoUploaded(response.data.video);
        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
          setUploadStatus('idle');
        }, 1500);
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      setUploadStatus('error');
      const errorMsg = error.response?.data?.error || error.message || 'Failed to upload video';
      alert(errorMsg);
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div style={{
      maxWidth: '56rem',
      margin: '0 auto',
      padding: '2rem 1rem'
    }}>
      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h2 style={{
          fontSize: '3rem',
          fontWeight: '800',
          background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: '0 0 1rem 0'
        }}>
          Transform Your Videos with AI
        </h2>
        <p style={{
          fontSize: '1.25rem',
          color: '#cbd5e1',
          lineHeight: '1.75'
        }}>
          Upload your screen recording and let our AI add professional scripts, voiceovers, and effects automatically.
        </p>
      </div>

      {/* Upload Area */}
      <div style={{
        backgroundColor: '#1e293b',
        borderRadius: '1rem',
        border: '1px solid #475569',
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        {uploadStatus !== 'uploading' ? (
          <div
            style={{
              border: '2px dashed #475569',
              borderRadius: '0.75rem',
              padding: '3rem',
              textAlign: 'center',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              backgroundColor: isUploading ? 'rgba(71, 85, 105, 0.2)' : 'rgba(71, 85, 105, 0.1)',
              transition: isUploading ? 'none' : 'all 0.3s'
            }}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onMouseEnter={(e) => !isUploading && (e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.1)')}
            onMouseLeave={(e) => !isUploading && (e.currentTarget.style.backgroundColor = 'rgba(71, 85, 105, 0.1)')}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              disabled={isUploading}
            />

            {uploadStatus === 'success' ? (
              <div>
                <div style={{
                  width: '4rem',
                  height: '4rem',
                  margin: '0 auto 1rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  borderRadius: '9999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <CheckCircle size={40} style={{ color: '#10b981' }} />
                </div>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981', margin: '0 0 0.5rem 0' }}>
                  ✓ Upload Successful!
                </p>
                <p style={{ color: '#cbd5e1', margin: 0 }}>Your video is ready for editing</p>
              </div>
            ) : uploadStatus === 'error' ? (
              <div>
                <div style={{
                  width: '4rem',
                  height: '4rem',
                  margin: '0 auto 1rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.2)',
                  borderRadius: '9999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AlertCircle size={40} style={{ color: '#ef4444' }} />
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#ef4444', margin: '0 0 0.5rem 0' }}>
                  Upload Failed
                </p>
                <p style={{ color: '#cbd5e1', margin: 0 }}>Please try again</p>
              </div>
            ) : (
              <div>
                <div style={{
                  width: '4rem',
                  height: '4rem',
                  margin: '0 auto 1rem',
                  backgroundColor: 'rgba(59, 130, 246, 0.2)',
                  borderRadius: '9999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Upload size={32} style={{ color: '#60a5fa' }} />
                </div>
                <p style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: 'white',
                  margin: '0 0 0.5rem 0'
                }}>
                  Click to upload or drag and drop
                </p>
                <p style={{ color: '#94a3b8', margin: 0 }}>
                  MP4, WebM, MOV, AVI (Maximum 100MB)
                </p>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '5rem',
              height: '5rem',
              margin: '0 auto 1.5rem',
              backgroundColor: 'rgba(59, 130, 246, 0.2)',
              borderRadius: '9999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'spin 1s linear infinite'
            }}>
              <Upload size={40} style={{ color: '#60a5fa' }} />
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white', margin: '0 0 0.5rem 0' }}>
              Uploading your video...
            </p>
            <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>Please wait while we process your file</p>

            {/* Progress Bar */}
            <div>
              <div style={{
                width: '100%',
                height: '0.75rem',
                backgroundColor: '#0f172a',
                borderRadius: '9999px',
                overflow: 'hidden',
                marginBottom: '0.75rem'
              }}>
                <div
                  style={{
                    height: '100%',
                    background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                    transition: 'width 0.3s',
                    width: `${uploadProgress}%`
                  }}
                />
              </div>
              <p style={{ fontSize: '1.125rem', fontWeight: '600', color: '#60a5fa', margin: 0 }}>
                {uploadProgress}%
              </p>
            </div>
          </div>
        )}
      </div>

      {/* How It Works */}
      <div style={{
        backgroundColor: 'rgba(30, 41, 59, 0.8)',
        borderRadius: '1rem',
        padding: '2rem',
        border: '1px solid #475569'
      }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white', margin: '0 0 1.5rem 0', textAlign: 'center' }}>
          How to Edit Your Video
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.5rem'
        }}>
          <div style={{
            backgroundColor: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            border: '1px solid #475569'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>1️⃣</div>
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: '0 0 0.5rem 0' }}>
              Upload Video
            </h4>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
              Select your video file above
            </p>
          </div>

          <div style={{
            backgroundColor: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            border: '1px solid #475569'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>2️⃣</div>
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: '0 0 0.5rem 0' }}>
              Process with AI
            </h4>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
              Click "Process" to generate script & voiceover
            </p>
          </div>

          <div style={{
            backgroundColor: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            border: '1px solid #475569'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>3️⃣</div>
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: '0 0 0.5rem 0' }}>
              Edit Details
            </h4>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
              Use Edit buttons to customize script & voiceover
            </p>
          </div>

          <div style={{
            backgroundColor: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            border: '1px solid #475569'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>4️⃣</div>
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: '0 0 0.5rem 0' }}>
              Export Video
            </h4>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
              Download your final video with all edits applied
            </p>
          </div>
        </div>
        <p style={{ color: '#60a5fa', fontSize: '0.875rem', marginTop: '1.5rem', marginBottom: 0, textAlign: 'center' }}>
          💡 Edit buttons appear after processing completes
        </p>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SimpleVideoUpload;
