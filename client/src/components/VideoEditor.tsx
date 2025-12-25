import React, { useState, useEffect, useRef } from 'react';
import { Download, Sparkles, Edit, Volume2, ArrowLeft, Zap, Eye, Film, Wand2, Share2, Mail, Hash } from 'lucide-react';

interface Video {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  status: 'uploaded' | 'processing' | 'completed' | 'error';
  script?: string;
  voiceover?: string;
  processedUrl?: string;
  processedFilename?: string;
  error?: string;
  aiContent?: {
    summary?: string;
    keywords?: string[];
    callToAction?: string;
    hashtags?: string[];
    shortDescription?: string;
    detailedDescription?: string;
    socialMediaPost?: string;
    emailSubject?: string;
    emailBody?: string;
  };
}

interface VideoEditorProps {
  video: Video;
  onBack: () => void;
  onProcess: (customizationOptions?: any) => void;
  onExport: () => void;
  isProcessing: boolean;
}

const VideoEditor: React.FC<VideoEditorProps> = ({ 
  video, 
  onBack, 
  onProcess, 
  onExport, 
  isProcessing 
}) => {
  const [script, setScript] = useState(video.script || '');
  const [voiceover, setVoiceover] = useState(video.voiceover || '');
  const [isEditingScript, setIsEditingScript] = useState(false);
  const [isEditingVoiceover, setIsEditingVoiceover] = useState(false);
  const [voiceType, setVoiceType] = useState('Natural Female');
  const [speechSpeed, setSpeechSpeed] = useState(1);
  const [language, setLanguage] = useState('English');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textSize, setTextSize] = useState('small');
  const [textPosition, setTextPosition] = useState('bottom');
  const [addSubtitles, setAddSubtitles] = useState(false);
  const [backgroundMusic, setBackgroundMusic] = useState('none');
  const [musicVolume, setMusicVolume] = useState(0.3);
  const [generatingContent, setGeneratingContent] = useState(false);
  
  // Video player refs
  const originalVideoRef = useRef<HTMLVideoElement>(null);
  const processedVideoRef = useRef<HTMLVideoElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Cleanup function for video players
  const cleanupVideos = () => {
    try {
      if (originalVideoRef.current) {
        originalVideoRef.current.pause();
        originalVideoRef.current.currentTime = 0;
      }
      if (processedVideoRef.current) {
        processedVideoRef.current.pause();
        processedVideoRef.current.currentTime = 0;
      }
    } catch (e) {
      console.warn('Cleanup warning:', e);
    }
  };

  useEffect(() => {
    setScript(video.script || '');
    setVoiceover(video.voiceover || '');
    
    // Cleanup when component unmounts or video changes
    return () => {
      cleanupVideos();
    };
  }, [video]);

  const statusColors: Record<string, string> = {
    completed: '#10b981',
    processing: '#f59e0b',
    error: '#ef4444',
    uploaded: '#3b82f6'
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', padding: '2rem 1rem' }}>
      {/* Header */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: '#1e293b',
        borderBottom: '1px solid #475569',
        padding: '1rem 0',
        marginBottom: '2rem'
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            onClick={onBack}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#cbd5e1',
              padding: '0.5rem'
            }}
          >
            <ArrowLeft size={24} />
          </button>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f1f5f9', margin: 0 }}>
              {video.originalName}
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#94a3b8', margin: 0 }}>
              {formatFileSize(video.size)}
            </p>
          </div>
          <div style={{
            padding: '0.5rem 1rem',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            fontWeight: '600',
            backgroundColor: statusColors[video.status] + '20',
            color: statusColors[video.status],
            border: `1px solid ${statusColors[video.status]}40`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            {video.status === 'processing' && <Zap size={16} style={{ animation: 'spin 1s linear infinite' }} />}
            {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        {/* Video Preview Section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {/* Original Video */}
          <div style={{
            backgroundColor: '#1e293b',
            borderRadius: '0.75rem',
            border: '1px solid #475569',
            overflow: 'hidden',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              backgroundColor: '#0f172a',
              aspectRatio: '16 / 9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative'
            }}>
              <video
                ref={originalVideoRef}
                controls
                style={{ width: '100%', height: '100%' }}
                src={`http://localhost:5000/uploads/${video.filename}`}
                onEnded={() => cleanupVideos()}
              />
              <div style={{
                position: 'absolute',
                top: '0.75rem',
                left: '0.75rem',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                color: '#cbd5e1',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Film size={14} /> Original
              </div>
            </div>
            <div style={{
              padding: '1rem',
              borderTop: '1px solid #475569',
              backgroundColor: '#0f172a'
            }}>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0 }}>
                <span style={{ fontWeight: '600', color: '#f1f5f9' }}>File:</span> {video.originalName}
              </p>
            </div>
          </div>

          {/* Processed Video */}
          <div style={{
            backgroundColor: '#1e293b',
            borderRadius: '0.75rem',
            border: `2px solid ${video.status === 'completed' ? '#10b981' : '#475569'}`,
            overflow: 'hidden',
            boxShadow: video.status === 'completed' ? '0 0 20px rgba(16, 185, 129, 0.2)' : '0 4px 6px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              backgroundColor: '#0f172a',
              aspectRatio: '16 / 9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {video.processedUrl ? (
                <video
                  ref={processedVideoRef}
                  controls
                  style={{ width: '100%', height: '100%' }}
                  src={`http://localhost:5000${video.processedUrl}`}
                  onEnded={() => cleanupVideos()}
                />
              ) : video.status === 'processing' ? (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ 
                    width: '60px', 
                    height: '60px', 
                    margin: '0 auto 1rem',
                    border: '4px solid #475569',
                    borderTop: '4px solid #a78bfa',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <p style={{ color: '#cbd5e1', fontWeight: '600' }}>Processing with AI...</p>
                  <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Adding effects & voiceover</p>
                </div>
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <Eye size={32} style={{ color: '#64748b', marginBottom: '1rem' }} />
                  <p style={{ color: '#94a3b8' }}>Click "Process with AI" to enhance</p>
                </div>
              )}
              
              {/* Subtitle Preview Overlay - Only shown when video is completed and text customization is enabled */}
              {video.status === 'completed' && addSubtitles && (
                <div style={{
                  position: 'absolute',
                  width: '80%',
                  maxWidth: '80%',
                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                  padding: '0.35rem 0.5rem',
                  borderRadius: '0.25rem',
                  color: textColor,
                  textAlign: 'center',
                  fontSize: textSize === 'small' ? '0.5rem' : textSize === 'medium' ? '0.65rem' : textSize === 'large' ? '0.8rem' : '0.95rem',
                  fontWeight: '400',
                  lineHeight: '1.2',
                  pointerEvents: 'none',
                  left: '50%',
                  top: textPosition === 'top' ? '3%' : textPosition === 'center' ? '50%' : 'auto',
                  bottom: textPosition === 'bottom' ? '5%' : 'auto',
                  transform: textPosition === 'center' ? 'translate(-50%, -50%)' : 'translateX(-50%)',
                  zIndex: 10,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  Preview
                </div>
              )}
              
              <div style={{
                position: 'absolute',
                top: '0.75rem',
                left: '0.75rem',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                color: '#a78bfa',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Sparkles size={14} style={{ animation: video.status === 'processing' ? 'spin 1s linear infinite' : 'none' }} /> 
                {video.status === 'processing' ? 'Processing...' : 'AI Enhanced'}
              </div>
            </div>
            <div style={{
              padding: '1rem',
              borderTop: `2px solid ${video.status === 'completed' ? '#10b981' : '#475569'}`,
              backgroundColor: '#0f172a'
            }}>
              {video.status === 'completed' && video.processedUrl ? (
                <div>
                  <p style={{ fontSize: '0.875rem', color: '#10b981', fontWeight: '600', margin: '0 0 0.75rem 0' }}>
                    ✓ AI Processing Complete
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: '#64748b' }}>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ AI Script Generated</div>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ Voiceover Added</div>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ Enhanced Colors</div>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ Noise Reduced</div>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ Color Graded</div>
                    <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.25rem' }}>✓ Audio Enhanced</div>
                  </div>
                </div>
              ) : video.status === 'processing' ? (
                <p style={{ fontSize: '0.875rem', color: '#f59e0b', margin: 0 }}>
                  ⏳ Processing your video...
                </p>
              ) : (
                <p style={{ fontSize: '0.875rem', color: '#94a3b8', margin: 0 }}>
                  Process to add AI enhancements
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Processing Controls */}
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '0.75rem',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <button
              onClick={() => onProcess({
                voiceType,
                language,
                speechSpeed,
                textColor,
                textSize,
                textPosition,
                addSubtitles,
                backgroundMusic,
                musicVolume
              })}
              disabled={isProcessing || video.status === 'processing'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 2rem',
                backgroundColor: isProcessing || video.status === 'processing' ? '#1e40af' : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: isProcessing || video.status === 'processing' ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                opacity: isProcessing || video.status === 'processing' ? 1 : 1,
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => !isProcessing && video.status !== 'processing' && (e.currentTarget.style.backgroundColor = '#1d4ed8')}
              onMouseLeave={(e) => !isProcessing && video.status !== 'processing' && (e.currentTarget.style.backgroundColor = '#2563eb')}
            >
              <Wand2 size={20} style={{ animation: isProcessing || video.status === 'processing' ? 'spin 1s linear infinite' : 'none' }} />
              {isProcessing || video.status === 'processing' ? 'Processing with AI...' : 'Process with AI'}
            </button>

            {video.status === 'completed' && !isProcessing && (
              <>
                <button
                  onClick={async () => {
                    setGeneratingContent(true);
                    try {
                      const response = await fetch(`http://localhost:5000/api/generate-content/${video.id}`, {
                        method: 'POST'
                      });
                      if (response.ok) {
                        const result = await response.json();
                        console.log('Content generated:', result);
                        alert('✅ AI content generated! All content types are now available for export.');
                        window.location.reload(); // Reload to show new content
                      } else {
                        alert('Failed to generate content');
                      }
                    } catch (error) {
                      alert('Error generating content: ' + error);
                    } finally {
                      setGeneratingContent(false);
                    }
                  }}
                  disabled={generatingContent}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 2rem',
                    backgroundColor: generatingContent ? '#8b5cf6' : '#a78bfa',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: generatingContent ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    opacity: generatingContent ? 0.7 : 1
                  }}
                  onMouseEnter={(e) => !generatingContent && (e.currentTarget.style.backgroundColor = '#9333ea')}
                  onMouseLeave={(e) => !generatingContent && (e.currentTarget.style.backgroundColor = '#a78bfa')}
                >
                  <Sparkles size={20} style={{ animation: generatingContent ? 'spin 1s linear infinite' : 'none' }} />
                  {generatingContent ? 'Generating Content...' : 'Generate AI Content'}
                </button>

                <button
                  onClick={onExport}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 2rem',
                    backgroundColor: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#059669')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#10b981')}
                >
                  <Download size={20} />
                  Export Video & Assets
                </button>
                <div style={{ 
                  padding: '0.75rem 1.25rem', 
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#10b981',
                  fontSize: '0.875rem',
                  fontWeight: '600'
                }}>
                  ✓ Ready to download
                </div>
              </>
            )}

            {video.status === 'error' && (
              <div style={{ 
                padding: '0.75rem 1.25rem', 
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '0.5rem',
                color: '#ef4444',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}>
                ⚠ Processing failed - try again
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {video.status === 'error' && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '0.75rem',
            padding: '1rem',
            marginBottom: '2rem'
          }}>
            <p style={{ color: '#ef4444', fontWeight: '600', margin: '0 0 0.5rem 0' }}>Processing failed</p>
            <p style={{ color: '#fca5a5', fontSize: '0.875rem', margin: 0 }}>{video.error}</p>
          </div>
        )}

        {/* Script Section */}
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '0.75rem',
          marginBottom: '2rem',
          overflow: 'hidden',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            backgroundColor: '#334155',
            padding: '1rem',
            borderBottom: '1px solid #475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', backgroundColor: 'rgba(59, 130, 246, 0.2)', borderRadius: '0.5rem' }}>
                <Film size={20} style={{ color: '#60a5fa' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: 'white', margin: 0 }}>
                AI-Generated Script
              </h3>
            </div>
            <button
              onClick={() => setIsEditingScript(!isEditingScript)}
              style={{
                display: video.status === 'completed' ? 'flex' : 'none',
                alignItems: 'center',
                padding: '0.5rem 1rem',
                color: '#60a5fa',
                backgroundColor: 'transparent',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'background 0.3s'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.1)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Edit size={16} style={{ marginRight: '0.5rem' }} />
              {isEditingScript ? 'Save' : 'Edit'}
            </button>
          </div>

          <div style={{ padding: '1.5rem' }}>
            {video.status === 'completed' ? (
              isEditingScript ? (
              <div>
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  style={{
                    width: '100%',
                    height: '14rem',
                    padding: '1rem',
                    backgroundColor: '#0f172a',
                    border: '1px solid #475569',
                    borderRadius: '0.5rem',
                    color: 'white',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                  placeholder="Edit your script here..."
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    onClick={() => setIsEditingScript(false)}
                    style={{
                      padding: '0.5rem 1rem',
                      color: '#94a3b8',
                      backgroundColor: 'transparent',
                      border: '1px solid #475569',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setIsEditingScript(false)}
                    style={{
                      padding: '0.5rem 1rem',
                      color: 'white',
                      backgroundColor: '#2563eb',
                      border: 'none',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                padding: '1rem',
                backgroundColor: 'rgba(71, 85, 105, 0.2)',
                borderRadius: '0.5rem',
                minHeight: '14rem',
                color: '#cbd5e1',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {script || 'Process the video to generate an AI script...'}
              </div>
            )
            ) : (
              <div style={{
                padding: '1rem',
                backgroundColor: 'rgba(71, 85, 105, 0.1)',
                borderRadius: '0.5rem',
                minHeight: '14rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b'
              }}>
                <p style={{ margin: 0 }}>Process the video to generate script...</p>
              </div>
            )
            }
          </div>
        </div>

        {/* Voiceover Section */}
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '0.75rem',
          overflow: 'hidden',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            backgroundColor: '#334155',
            padding: '1rem',
            borderBottom: '1px solid #475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', backgroundColor: 'rgba(168, 85, 247, 0.2)', borderRadius: '0.5rem' }}>
                <Volume2 size={20} style={{ color: '#d8b4fe' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: 'white', margin: 0 }}>
                Voiceover & Audio
              </h3>
            </div>
            <button
              onClick={() => setIsEditingVoiceover(!isEditingVoiceover)}
              style={{
                display: video.status === 'completed' ? 'flex' : 'none',
                alignItems: 'center',
                padding: '0.5rem 1rem',
                color: '#d8b4fe',
                backgroundColor: 'transparent',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'background 0.3s'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(168, 85, 247, 0.1)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Edit size={16} style={{ marginRight: '0.5rem' }} />
              {isEditingVoiceover ? 'Save' : 'Edit'}
            </button>
          </div>

          <div style={{ padding: '1.5rem' }}>
            {video.status === 'completed' ? (
              isEditingVoiceover ? (
              <div>
                <textarea
                  value={voiceover}
                  onChange={(e) => setVoiceover(e.target.value)}
                  style={{
                    width: '100%',
                    height: '10rem',
                    padding: '1rem',
                    backgroundColor: '#0f172a',
                    border: '1px solid #475569',
                    borderRadius: '0.5rem',
                    color: 'white',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                  placeholder="Edit voiceover script..."
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                  <button
                    onClick={() => setIsEditingVoiceover(false)}
                    style={{
                      padding: '0.5rem 1rem',
                      color: '#94a3b8',
                      backgroundColor: 'transparent',
                      border: '1px solid #475569',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setIsEditingVoiceover(false)}
                    style={{
                      padding: '0.5rem 1rem',
                      color: 'white',
                      backgroundColor: '#8b5cf6',
                      border: 'none',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                padding: '1rem',
                backgroundColor: 'rgba(71, 85, 105, 0.2)',
                borderRadius: '0.5rem',
                minHeight: '10rem',
                color: '#cbd5e1',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {voiceover || 'Voiceover will be generated when processing...'}
              </div>
            )
            ) : (
              <div style={{
                padding: '1rem',
                backgroundColor: 'rgba(71, 85, 105, 0.1)',
                borderRadius: '0.5rem',
                minHeight: '10rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b'
              }}>
                <p style={{ margin: 0 }}>Voiceover will be generated when processing...</p>
              </div>
            )
            }

            {/* Audio Settings */}
            {video.status === 'completed' && (
            <div style={{
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid #475569'
            }}>
              {/* Voice Customization */}
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '1rem' }}>Voice Customization</h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1.5rem'
                }}>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Voice Type
                    </label>
                    <select
                      value={voiceType}
                      onChange={(e) => setVoiceType(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#0f172a',
                        border: '1px solid #475569',
                        borderRadius: '0.375rem',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option>Natural Male</option>
                      <option>Natural Female</option>
                      <option>Professional Male</option>
                      <option>Professional Female</option>
                      <option>Energetic Male</option>
                      <option>Energetic Female</option>
                      <option>Calm Male</option>
                      <option>Calm Female</option>
                      <option>Robotic</option>
                      <option>Friendly</option>
                    </select>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#0f172a',
                        border: '1px solid #475569',
                        borderRadius: '0.375rem',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option>English</option>
                      <option>Spanish</option>
                      <option>French</option>
                      <option>German</option>
                      <option>Italian</option>
                      <option>Portuguese</option>
                      <option>Dutch</option>
                      <option>Russian</option>
                      <option>Hindi</option>
                      <option>Japanese</option>
                      <option>Korean</option>
                      <option>Chinese (Simplified)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Speech Speed: {speechSpeed.toFixed(1)}x
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={speechSpeed}
                      onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                      style={{ width: '100%', cursor: 'pointer' }}
                    />
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: '#64748b',
                      marginTop: '0.5rem'
                    }}>
                      <span>Slow</span>
                      <span>Normal</span>
                      <span>Fast</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Text Customization */}
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '1rem' }}>Text & Subtitle Customization</h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1.5rem'
                }}>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Add Subtitles
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => setAddSubtitles(true)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          backgroundColor: addSubtitles ? '#3b82f6' : '#1e293b',
                          color: addSubtitles ? 'white' : '#64748b',
                          border: `1px solid ${addSubtitles ? '#2563eb' : '#475569'}`,
                          borderRadius: '0.375rem',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => setAddSubtitles(false)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          backgroundColor: !addSubtitles ? '#3b82f6' : '#1e293b',
                          color: !addSubtitles ? 'white' : '#64748b',
                          border: `1px solid ${!addSubtitles ? '#2563eb' : '#475569'}`,
                          borderRadius: '0.375rem',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Text Position
                    </label>
                    <select
                      value={textPosition}
                      onChange={(e) => setTextPosition(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#0f172a',
                        border: '1px solid #475569',
                        borderRadius: '0.375rem',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Text Size
                    </label>
                    <select
                      value={textSize}
                      onChange={(e) => setTextSize(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#0f172a',
                        border: '1px solid #475569',
                        borderRadius: '0.375rem',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="xl">Extra Large</option>
                    </select>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Text Color
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        style={{
                          width: '50px',
                          height: '36px',
                          padding: '0.25rem',
                          border: '1px solid #475569',
                          borderRadius: '0.375rem',
                          cursor: 'pointer'
                        }}
                      />
                      <input
                        type="text"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          backgroundColor: '#0f172a',
                          border: '1px solid #475569',
                          borderRadius: '0.375rem',
                          color: 'white',
                          fontFamily: 'monospace'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Audio Background Music */}
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '1rem' }}>Background Audio</h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1.5rem'
                }}>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Background Music
                    </label>
                    <select
                      value={backgroundMusic}
                      onChange={(e) => setBackgroundMusic(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#0f172a',
                        border: '1px solid #475569',
                        borderRadius: '0.375rem',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="none">None</option>
                      <option value="upbeat">Upbeat & Energetic</option>
                      <option value="calm">Calm & Peaceful</option>
                      <option value="corporate">Corporate & Professional</option>
                      <option value="cinematic">Cinematic & Dramatic</option>
                      <option value="ambient">Ambient & Minimal</option>
                      <option value="uplifting">Uplifting & Inspiring</option>
                      <option value="funky">Funky & Fun</option>
                      <option value="techno">Techno & Modern</option>
                    </select>
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      marginBottom: '0.75rem'
                    }}>
                      Music Volume: {Math.round(musicVolume * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      style={{ width: '100%', cursor: 'pointer' }}
                      disabled={backgroundMusic === 'none'}
                    />
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: '#64748b',
                      marginTop: '0.5rem'
                    }}>
                      <span>Silent</span>
                      <span>Balanced</span>
                      <span>Loud</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Features Summary Section */}
      {video.status === 'completed' && (
        <div style={{
          maxWidth: '1280px',
          margin: '0 auto',
          marginTop: '2rem',
          backgroundColor: '#1e293b',
          border: '2px solid rgba(167, 139, 250, 0.3)',
          borderRadius: '0.75rem',
          padding: '2rem',
          boxShadow: '0 0 20px rgba(167, 139, 250, 0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              backgroundColor: 'rgba(167, 139, 250, 0.2)',
              borderRadius: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a78bfa',
              fontSize: '1.5rem'
            }}>
              ✓
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#f1f5f9', margin: 0 }}>
              All AI Features Applied
            </h3>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem'
          }}>
            {/* AI Script Feature */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #60a5fa',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#60a5fa', margin: '0 0 0.5rem 0' }}>
                📝 AI-Generated Script
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Professional instructional script generated by Cohere AI with clear structure, introduction, steps, and conclusion.
              </p>
            </div>

            {/* Voiceover Feature */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #a78bfa',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#d8b4fe', margin: '0 0 0.5rem 0' }}>
                🎙️ AI Voiceover
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Engaging voiceover script generated by AI and converted to speech. Professional and friendly tone, perfectly synced with video.
              </p>
            </div>

            {/* Visual Enhancement */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #10b981',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#10b981', margin: '0 0 0.5rem 0' }}>
                🎨 Enhanced Visuals
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Brightness +12%, saturation increased by 40%, and professional contrast enhancement for a polished look.
              </p>
            </div>

            {/* Noise Reduction */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #f59e0b',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#fbbf24', margin: '0 0 0.5rem 0' }}>
                🔇 Noise Reduction
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Advanced filter applied to remove background noise and improve video clarity and quality.
              </p>
            </div>

            {/* Color Grading */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #f87171',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#fb7185', margin: '0 0 0.5rem 0' }}>
                🎬 Color Grading
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Professional color grading applied with adaptive quantization for optimal quality and consistent tones.
              </p>
            </div>

            {/* Audio Enhancement */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #06b6d4',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#22d3ee', margin: '0 0 0.5rem 0' }}>
                🔊 Audio Enhancement
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Professional audio normalization and loudness enhancement. Clear dialogue with balanced levels.
              </p>
            </div>

            {/* Multiple Voice Options */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #ec4899',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#f472b6', margin: '0 0 0.5rem 0' }}>
                🎙️ Multiple Voice Types
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                10+ voice options in 12+ languages with adjustable speech speed (0.5x - 2x).
              </p>
            </div>

            {/* Text Customization */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #8b5cf6',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#c4b5fd', margin: '0 0 0.5rem 0' }}>
                📝 Advanced Text Customization
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                Subtitles with custom colors, sizes (small to XL), and positions (top/center/bottom).
              </p>
            </div>

            {/* Background Music */}
            <div style={{
              backgroundColor: '#334155',
              borderLeft: '4px solid #14b8a6',
              padding: '1.25rem',
              borderRadius: '0.5rem'
            }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#2dd4bf', margin: '0 0 0.5rem 0' }}>
                🎵 Background Music
              </h4>
              <p style={{ fontSize: '0.875rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                8 music styles including upbeat, calm, corporate, cinematic, and more with volume control.
              </p>
            </div>
          </div>

          <div style={{
            marginTop: '1.5rem',
            padding: '1rem',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '0.5rem',
            color: '#10b981',
            fontSize: '0.875rem',
            textAlign: 'center',
            fontWeight: '500'
          }}>
            ✓ Your video is enhanced with 10 AI features & unlimited customization options, ready for export
          </div>
        </div>
      )}

        {/* AI-Generated Content Sections */}
        {video.aiContent && (
          <>
            {/* Summary Section */}
            {video.aiContent.summary && (
              <div style={{
                backgroundColor: '#1e293b',
                border: '1px solid #475569',
                borderRadius: '0.75rem',
                marginBottom: '2rem',
                overflow: 'hidden',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
              }}>
                <div style={{
                  backgroundColor: '#334155',
                  padding: '1rem',
                  borderBottom: '1px solid #475569',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <div style={{ padding: '0.5rem', backgroundColor: 'rgba(34, 211, 238, 0.2)', borderRadius: '0.5rem' }}>
                    <Eye size={20} style={{ color: '#22d3ee' }} />
                  </div>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: 'white', margin: 0 }}>
                    Video Summary
                  </h3>
                </div>
                <div style={{ padding: '1.5rem' }}>
                  <div style={{
                    padding: '1rem',
                    backgroundColor: 'rgba(71, 85, 105, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#cbd5e1',
                    lineHeight: '1.6'
                  }}>
                    {video.aiContent.summary}
                  </div>
                </div>
              </div>
            )}

            {/* Keywords & Hashtags */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {video.aiContent.keywords && video.aiContent.keywords.length > 0 && (
                <div style={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #475569',
                  borderRadius: '0.75rem',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    backgroundColor: '#334155',
                    padding: '1rem',
                    borderBottom: '1px solid #475569',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}>
                    <Hash size={20} style={{ color: '#d8b4fe' }} />
                    <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Keywords</h3>
                  </div>
                  <div style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                      {video.aiContent.keywords.map((keyword, idx) => (
                        <span key={idx} style={{
                          backgroundColor: 'rgba(168, 85, 247, 0.2)',
                          border: '1px solid rgba(168, 85, 247, 0.5)',
                          color: '#d8b4fe',
                          padding: '0.4rem 0.8rem',
                          borderRadius: '0.375rem',
                          fontSize: '0.875rem'
                        }}>{keyword}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {video.aiContent.hashtags && video.aiContent.hashtags.length > 0 && (
                <div style={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #475569',
                  borderRadius: '0.75rem',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    backgroundColor: '#334155',
                    padding: '1rem',
                    borderBottom: '1px solid #475569',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}>
                    <Hash size={20} style={{ color: '#60a5fa' }} />
                    <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Hashtags</h3>
                  </div>
                  <div style={{ padding: '1.5rem' }}>
                    <div style={{
                      padding: '1rem',
                      backgroundColor: 'rgba(71, 85, 105, 0.2)',
                      borderRadius: '0.5rem',
                      color: '#60a5fa',
                      fontWeight: '500'
                    }}>
                      {video.aiContent.hashtags.join(' ')}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Short & Detailed Descriptions */}
            {video.aiContent.shortDescription && (
              <div style={{
                backgroundColor: '#1e293b',
                border: '1px solid #475569',
                borderRadius: '0.75rem',
                marginBottom: '2rem',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Share2 size={20} style={{ color: '#10b981' }} />
                  <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Social Media Description</h3>
                </div>
                <div style={{
                  padding: '1rem',
                  backgroundColor: 'rgba(71, 85, 105, 0.2)',
                  borderRadius: '0.5rem',
                  color: '#cbd5e1',
                  lineHeight: '1.6'
                }}>
                  {video.aiContent.shortDescription}
                </div>
              </div>
            )}

            {video.aiContent.detailedDescription && (
              <div style={{
                backgroundColor: '#1e293b',
                border: '1px solid #475569',
                borderRadius: '0.75rem',
                marginBottom: '2rem',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Film size={20} style={{ color: '#e2e8f0' }} />
                  <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Platform Description</h3>
                </div>
                <div style={{
                  padding: '1rem',
                  backgroundColor: 'rgba(71, 85, 105, 0.2)',
                  borderRadius: '0.5rem',
                  color: '#cbd5e1',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap'
                }}>
                  {video.aiContent.detailedDescription}
                </div>
              </div>
            )}

            {/* Email & CTA */}
            {(video.aiContent.emailSubject || video.aiContent.callToAction) && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                {video.aiContent.callToAction && (
                  <div style={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '0.75rem',
                    padding: '1.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                      <Zap size={20} style={{ color: '#ef4444' }} />
                      <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: 0 }}>CTA</h3>
                    </div>
                    <div style={{
                      padding: '1rem',
                      backgroundColor: 'rgba(71, 85, 105, 0.2)',
                      borderRadius: '0.5rem',
                      color: '#cbd5e1',
                      lineHeight: '1.6'
                    }}>
                      {video.aiContent.callToAction}
                    </div>
                  </div>
                )}

                {video.aiContent.emailSubject && (
                  <div style={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '0.75rem',
                    padding: '1.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                      <Mail size={20} style={{ color: '#f59e0b' }} />
                      <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Email Subject</h3>
                    </div>
                    <div style={{
                      padding: '1rem',
                      backgroundColor: 'rgba(71, 85, 105, 0.2)',
                      borderRadius: '0.5rem',
                      color: '#cbd5e1',
                      lineHeight: '1.6'
                    }}>
                      {video.aiContent.emailSubject}
                    </div>
                  </div>
                )}
              </div>
            )}

            {video.aiContent.emailBody && (
              <div style={{
                backgroundColor: '#1e293b',
                border: '1px solid #475569',
                borderRadius: '0.75rem',
                marginBottom: '2rem',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Mail size={20} style={{ color: '#f59e0b' }} />
                  <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'white', margin: 0 }}>Email Body</h3>
                </div>
                <div style={{
                  padding: '1rem',
                  backgroundColor: 'rgba(71, 85, 105, 0.2)',
                  borderRadius: '0.5rem',
                  color: '#cbd5e1',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap'
                }}>
                  {video.aiContent.emailBody}
                </div>
              </div>
            )}
          </>
        )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default VideoEditor;
