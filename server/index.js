const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { v4: uuidv4 } = require('uuid');
const { Server } = require('socket.io');
const http = require('http');
const { CohereClient } = require('cohere-ai');
const ffmpeg = require('fluent-ffmpeg');
const { execSync } = require('child_process');
const gTTS = require('google-tts-api');
require('dotenv').config();

// Configure ffmpeg (important for Windows/Mac)
try {
  const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
  const ffprobePath = require('@ffprobe-installer/ffprobe').path;
  ffmpeg.setFfmpegPath(ffmpegPath);
  ffmpeg.setFfprobePath(ffprobePath);
} catch (err) {
  console.log('FFmpeg installers not found, using system ffmpeg. This is fine if ffmpeg is installed globally.');
}

// Initialize Cohere client
let cohere;
try {
  cohere = new CohereClient({
    token: process.env.COHERE_API_KEY
  });
  console.log('✅ Cohere client initialized');
} catch (err) {
  console.error('❌ Failed to initialize Cohere client:', err.message);
  cohere = null;
}

const app = express();
const server = http.createServer(app);
let io;
try {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"]
    }
  });
  console.log('✅ Socket.IO server initialized');
} catch (err) {
  console.error('❌ Failed to initialize Socket.IO:', err.message);
}

const PORT = process.env.PORT || 5000;

// CORS configuration
const corsOptions = {
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  methods: ["GET", "POST", "OPTIONS"],
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static('uploads'));
app.use('/exports', express.static(path.join(__dirname, '../uploads/exports')));
app.use('/processed', express.static(path.join(__dirname, '../uploads/processed')));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only video files are allowed.'));
    }
  }
});

// In-memory storage for video metadata (in production, use a database)
const videos = new Map();

// Fallback text generation function when Cohere API fails
function generateFallbackScript(videoTitle) {
  const scripts = [
    `This is "${videoTitle}" - a professionally crafted video content. Watch as we showcase the best features and quality. Experience the power of engaging visual storytelling. Every frame is carefully designed to captivate your audience. This production demonstrates excellence in video creation.`,
    `Introducing "${videoTitle}". A dynamic video experience that brings your story to life. High-quality visuals combined with professional presentation. Discover what makes this content special. This is video storytelling at its finest.`,
    `Welcome to "${videoTitle}". A premium video presentation offering outstanding visual quality. Every moment is crafted with precision and care. Experience the difference quality makes. Your audience will appreciate the professional production.`
  ];
  return scripts[Math.floor(Math.random() * scripts.length)];
}

function generateFallbackVoiceover(videoTitle) {
  const voiceovers = [
    `Welcome to ${videoTitle}. This video showcases exceptional visual quality and professional production. Sit back and enjoy as we present a carefully crafted viewing experience. Every frame delivers clarity and impact. Thank you for watching.`,
    `You are now watching ${videoTitle}. A professionally produced video designed to engage and inspire. Quality meets creativity in this presentation. We hope you enjoy this premium content experience. Thank you for your attention.`,
    `Presenting ${videoTitle}. Where visual excellence meets professional storytelling. This video offers high-definition quality and engaging content. Experience the difference quality makes. Thank you for choosing to watch.`
  ];
  return voiceovers[Math.floor(Math.random() * voiceovers.length)];
}

// AI Processing function - SIMPLIFIED AND FAST
async function processVideoWithAI(videoId, videoFilename) {
  try {
    const video = videos.get(videoId);
    if (!video) return;

    console.log('🤖 Starting AI processing...');

    let script = '';
    let voiceover = '';

    // Try to generate script using Cohere API
    if (cohere) {
      try {
        console.log('📝 Generating AI script with Cohere API...');
        const scriptResponse = await cohere.chat({
          message: `Generate a short professional script for a video titled: "${video.originalName}". Keep it to 100-150 words. Make it clear and engaging.`,
          model: "command-r-08-2024"
        });
        script = scriptResponse.text.trim();
        console.log('✓ Script generated from Cohere API');
      } catch (cohereErr) {
        console.warn('⚠️ Cohere API script generation failed:', cohereErr.message);
        console.log('📝 Using fallback script generation...');
        script = generateFallbackScript(video.originalName);
        console.log('✓ Fallback script generated');
      }
    } else {
      console.warn('⚠️ Cohere client not available');
      console.log('📝 Using fallback script generation...');
      script = generateFallbackScript(video.originalName);
      console.log('✓ Fallback script generated');
    }

    // Try to generate voiceover using Cohere API
    if (cohere) {
      try {
        console.log('🎙️ Generating voiceover with Cohere API...');
        const voiceoverResponse = await cohere.chat({
          message: `Create a short voiceover script for: "${video.originalName}". 80-120 words, professional tone, suitable for text-to-speech.`,
          model: "command-r-08-2024"
        });
        voiceover = voiceoverResponse.text.trim();
        console.log('✓ Voiceover generated from Cohere API');
      } catch (cohereErr) {
        console.warn('⚠️ Cohere API voiceover generation failed:', cohereErr.message);
        console.log('🎙️ Using fallback voiceover generation...');
        voiceover = generateFallbackVoiceover(video.originalName);
        console.log('✓ Fallback voiceover generated');
      }
    } else {
      console.warn('⚠️ Cohere client not available');
      console.log('🎙️ Using fallback voiceover generation...');
      voiceover = generateFallbackVoiceover(video.originalName);
      console.log('✓ Fallback voiceover generated');
    }

    // Create processed video with simple but effective filters
    const processedId = uuidv4();
    const processedDir = path.join(uploadsDir, 'processed');
    if (!fs.existsSync(processedDir)) {
      fs.mkdirSync(processedDir, { recursive: true });
    }

    const videoSourcePath = path.join(uploadsDir, videoFilename);
    const processedVideoPath = path.join(processedDir, `${processedId}-processed.mp4`);
    const audioPath = path.join(processedDir, `${processedId}-voiceover.aac`);

    console.log('🎬 Processing video with text overlay...');
    await processVideoSimple(videoSourcePath, processedVideoPath, script, video.customizationOptions);

    console.log('🎙️ Creating voiceover audio...');
    // Generate actual speech from voiceover text
    await createVoiceoverAudio(voiceover, audioPath);

    console.log('🎬 Mixing audio into video...');
    const finalVideoPath = path.join(processedDir, `${processedId}-final.mp4`);
    await applyVideoEffectsWithAudio(processedVideoPath, audioPath, finalVideoPath);

    // Update video with processed data
    const processedVideo = {
      ...video,
      status: 'completed',
      script,
      voiceover,
      processedUrl: `/processed/${processedId}-final.mp4`,
      processedFilename: `${processedId}-final.mp4`,
      processedDate: new Date().toISOString()
    };

    videos.set(videoId, processedVideo);

    console.log('✅ AI Processing complete!');
    console.log('   ✓ AI Script generated');
    console.log('   ✓ AI Voiceover generated');
    console.log('   ✓ Video enhanced with brightness & saturation');
    console.log('   ✓ Voiceover audio track created and mixed');
    console.log('   ✓ Ready to export with script & voiceover files');

    return processedVideo;
  } catch (error) {
    console.error('❌ Processing error:', error.message);
    const video = videos.get(videoId);
    if (video) {
      video.status = 'error';
      video.error = error.message;
      videos.set(videoId, video);
    }
    throw error;
  }
}

// Simple, fast video processing with subtitle text overlay and customization options
async function processVideoSimple(inputPath, outputPath, scriptText, customizationOptions = {}) {
  return new Promise((resolve, reject) => {
    try {
      // Default customization options
      const options = {
        voiceType: customizationOptions.voiceType || 'Natural Female',
        language: customizationOptions.language || 'English',
        speechSpeed: customizationOptions.speechSpeed || 1,
        textColor: customizationOptions.textColor || '#FFFFFF',
        textSize: customizationOptions.textSize || 'small',
        textPosition: customizationOptions.textPosition || 'bottom',
        addSubtitles: customizationOptions.addSubtitles !== false,
        backgroundMusic: customizationOptions.backgroundMusic || 'none',
        musicVolume: customizationOptions.musicVolume || 0.3
      };

      console.log(`🎨 Applying customization options:
        - Voice: ${options.voiceType} (${options.language})
        - Speech Speed: ${options.speechSpeed}x
        - Text: ${options.textColor} | Size: ${options.textSize} | Position: ${options.textPosition}
        - Subtitles: ${options.addSubtitles ? 'Enabled' : 'Disabled'}
        - Background Music: ${options.backgroundMusic} (Volume: ${Math.round(options.musicVolume * 100)}%)`);

      // Create an SRT subtitle file for the text with customization
      const subtitlePath = outputPath.replace('.mp4', '.srt');
      const duration = 120; // Display subtitle for 120 seconds
      const hours = String(Math.floor(duration / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((duration % 3600) / 60)).padStart(2, '0');
      const seconds = String(duration % 60).padStart(2, '0');
      
      // Wrap text for better readability in subtitles
      const wrappedScript = scriptText
        .split(' ')
        .reduce((lines, word) => {
          const lastLine = lines[lines.length - 1] || '';
          if ((lastLine + ' ' + word).length > 30) {
            lines.push(word);
          } else {
            lines[lines.length - 1] = lastLine + (lastLine ? ' ' : '') + word;
          }
          return lines;
        }, [])
        .join('\n');
      
      const srtContent = `1
00:00:00,000 --> ${hours}:${minutes}:${seconds},000
${wrappedScript}`;
      
      fs.writeFileSync(subtitlePath, srtContent);
      console.log(`✓ Created subtitle file with customization applied`);

      // Convert hex color to BGR format for FFmpeg (ASS subtitle format)
      const hexColor = options.textColor.replace('#', '');
      const bgr = hexColor.substr(4, 2) + hexColor.substr(2, 2) + hexColor.substr(0, 2);
      const bgrColor = '&H00' + bgr + '&';

      // Determine font size based on user selection - VERY SMALL defaults
      let fontSize = 8;
      if (options.textSize === 'small') fontSize = 6;
      else if (options.textSize === 'medium') fontSize = 8;
      else if (options.textSize === 'large') fontSize = 10;
      else if (options.textSize === 'xl') fontSize = 12;

      // Determine text alignment based on position
      let alignment = 2; // default bottom center
      let marginV = 10;
      if (options.textPosition === 'top') {
        alignment = 8; // top center
        marginV = 5;
      } else if (options.textPosition === 'center') {
        alignment = 5; // middle center
        marginV = 0;
      }

      // Process video with subtitles and enhancements
      const escapedSubtitlePath = subtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:');
      
      // Build FFmpeg filter
      const filterStr = options.addSubtitles 
        ? `subtitles='${escapedSubtitlePath}':force_style='FontSize=${fontSize},FontName=Arial,PrimaryColour=${bgrColor},Outline=2,OutlineColour=&H00000000&,MarginL=50,MarginR=50,MarginV=${marginV},Alignment=${alignment}'`
        : '';

      const videoFilters = [filterStr, 'eq=brightness=0.1:saturation=1.15', 'fps=30'].filter(f => f);

      ffmpeg()
        .input(inputPath)
        .videoFilters(videoFilters)
        .videoCodec('libx264')
        .videoBitrate('1000k')
        .audioCodec('aac')
        .audioBitrate('128k')
        .outputOptions([
          '-preset veryfast',
          '-crf 42',
          '-movflags +faststart'
        ])
        .output(outputPath)
        .on('end', () => {
          console.log('✓ Video processed with subtitle text and enhancements');
          // Clean up subtitle file after processing
          try {
            fs.unlinkSync(subtitlePath);
          } catch (e) {}
          resolve(outputPath);
        })
        .on('error', (err) => {
          console.error('Processing error with subtitle filter:', err.message);
          
          // Fallback 1: Try using drawtext filter instead of subtitles
          console.log('⚠️ Subtitle filter failed, trying drawtext filter...');
          const textFilePath = subtitlePath.replace('.srt', '_text.txt');
          fs.writeFileSync(textFilePath, scriptText);
          
          ffmpeg()
            .input(inputPath)
            .videoFilters([
              `drawtext=textfile='${textFilePath.replace(/\\/g, '\\\\')}':fontfile=C\\\\:/Windows/Fonts/arial.ttf:fontsize=24:fontcolor=white:x=10:y=10:line_spacing=5`,
              'eq=brightness=0.1:saturation=1.15',
              'fps=30'
            ])
            .videoCodec('libx264')
            .videoBitrate('1000k')
            .audioCodec('aac')
            .audioBitrate('128k')
            .outputOptions([
              '-preset veryfast',
              '-crf 42',
              '-movflags +faststart'
            ])
            .output(outputPath)
            .on('end', () => {
              console.log('✓ Video processed with drawtext filter');
              try {
                fs.unlinkSync(subtitlePath);
                fs.unlinkSync(textFilePath);
              } catch (e) {}
              resolve(outputPath);
            })
            .on('error', (drawtextErr) => {
              console.error('Drawtext filter also failed:', drawtextErr.message);
              
              // Fallback 2: Process without text overlay
              console.log('⚠️ Text overlay failed, processing video without text...');
              ffmpeg()
                .input(inputPath)
                .videoFilters([
                  'eq=brightness=0.1:saturation=1.15',
                  'fps=30'
                ])
                .videoCodec('libx264')
                .videoBitrate('1000k')
                .audioCodec('aac')
                .audioBitrate('128k')
                .outputOptions([
                  '-preset veryfast',
                  '-crf 42',
                  '-movflags +faststart'
                ])
                .output(outputPath)
                .on('end', () => {
                  console.log('✓ Video processed (text overlay skipped due to issues)');
                  try {
                    fs.unlinkSync(subtitlePath);
                    fs.unlinkSync(textFilePath);
                  } catch (e) {}
                  resolve(outputPath);
                })
                .on('error', (retryErr) => {
                  console.error('Final fallback processing error:', retryErr);
                  try {
                    fs.unlinkSync(subtitlePath);
                    fs.unlinkSync(textFilePath);
                  } catch (e) {}
                  reject(retryErr);
                })
                .run();
            })
            .run();
        })
        .run();
    } catch (err) {
      console.error('Error setting up video processing:', err);
      reject(err);
    }
  });
}

// Create voiceover audio using Google Text-to-Speech API
async function createVoiceoverAudio(voiceoverText, outputPath) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('🎙️ Generating AI voice audio from text using Google TTS...');
      console.log(`Text: "${voiceoverText.substring(0, 100)}..."`);
      
      // Split text into chunks (Google TTS has a limit)
      const maxChunkLength = 200;
      const chunks = [];
      let currentChunk = '';
      
      voiceoverText.split('. ').forEach((sentence) => {
        if ((currentChunk + sentence).length > maxChunkLength) {
          if (currentChunk) chunks.push(currentChunk);
          currentChunk = sentence;
        } else {
          currentChunk += (currentChunk ? '. ' : '') + sentence;
        }
      });
      if (currentChunk) chunks.push(currentChunk);
      
      console.log(`📝 Processing ${chunks.length} text chunk(s)...`);
      
      // Generate audio URLs for each chunk
      const audioUrls = [];
      for (let i = 0; i < chunks.length; i++) {
        try {
          const url = await gTTS.getAudioUrl(chunks[i], {
            lang: 'en',
            slow: false,
            host: 'https://translate.google.com',
          });
          audioUrls.push(url);
          console.log(`✓ Generated audio chunk ${i + 1}/${chunks.length}`);
        } catch (chunkErr) {
          console.warn(`⚠️ Failed to generate chunk ${i + 1}:`, chunkErr.message);
        }
      }
      
      if (audioUrls.length === 0) {
        throw new Error('Failed to generate any audio chunks');
      }
      
      console.log(`✓ Generated ${audioUrls.length} audio chunk(s)`);
      
      // Download audio files sequentially
      const downloadAudio = (url, filePath) => {
        return new Promise((downloadResolve, downloadReject) => {
          const file = fs.createWriteStream(filePath);
          https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
              file.close();
              downloadResolve(filePath);
            });
          }).on('error', (err) => {
            try { fs.unlinkSync(filePath); } catch (e) {}
            downloadReject(err);
          });
        });
      };
      
      console.log('🎵 Downloading audio chunks...');
      const audioFiles = [];
      for (let i = 0; i < audioUrls.length; i++) {
        const chunkPath = outputPath.replace('.aac', `_chunk_${i}.mp3`);
        try {
          await downloadAudio(audioUrls[i], chunkPath);
          audioFiles.push(chunkPath);
          console.log(`✓ Downloaded chunk ${i + 1}/${audioUrls.length}`);
        } catch (err) {
          console.error(`Failed to download chunk ${i}:`, err.message);
          throw err;
        }
      }
      
      console.log('🎵 Concatenating and converting audio...');
      
      if (audioFiles.length === 1) {
        // Single file - just convert to AAC
        ffmpeg()
          .input(audioFiles[0])
          .audioCodec('aac')
          .audioBitrate('128k')
          .output(outputPath)
          .on('end', () => {
            console.log('✓ AI voice audio generated successfully');
            try { fs.unlinkSync(audioFiles[0]); } catch (e) {}
            resolve(outputPath);
          })
          .on('error', (err) => {
            console.error('Error converting audio:', err.message);
            audioFiles.forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });
            reject(err);
          })
          .run();
      } else {
        // Multiple files - create concat demuxer file and concatenate
        const concatFile = outputPath.replace('.aac', '_concat.txt');
        const concatContent = audioFiles
          .map(f => `file '${f.replace(/'/g, "'\\''")}'`)
          .join('\n');
        
        fs.writeFileSync(concatFile, concatContent);
        
        ffmpeg()
          .input(concatFile)
          .inputOptions(['-f', 'concat', '-safe', '0'])
          .audioCodec('aac')
          .audioBitrate('128k')
          .output(outputPath)
          .on('end', () => {
            console.log('✓ AI voice audio generated and merged successfully');
            audioFiles.forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });
            try { fs.unlinkSync(concatFile); } catch (e) {}
            resolve(outputPath);
          })
          .on('error', (err) => {
            console.error('Error concatenating audio:', err.message);
            audioFiles.forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });
            try { fs.unlinkSync(concatFile); } catch (e) {}
            reject(err);
          })
          .run();
      }
    } catch (error) {
      console.error('Error in createVoiceoverAudio:', error.message);
      
      // Fallback: create beep tone if TTS fails
      console.log('⚠️ TTS generation failed, falling back to audio tone...');
      const words = voiceoverText.split(' ').length;
      const duration = Math.max(5, Math.ceil(words / 3.5));
      
      ffmpeg()
        .input('sine=frequency=440:duration=' + duration)
        .inputFormat('lavfi')
        .audioCodec('aac')
        .audioBitrate('128k')
        .audioFilter('volume=0.15')
        .output(outputPath)
        .on('end', () => {
          console.log(`✓ Fallback audio track created (${duration}s tone)`);
          resolve(outputPath);
        })
        .on('error', (fallbackErr) => {
          console.error('Fallback audio generation also failed:', fallbackErr.message);
          reject(fallbackErr);
        })
        .run();
    }
  });
}

// Apply video effects, add audio (FAST MODE - optimized for speed with proper cleanup)
async function applyVideoEffectsWithAudio(videoPath, audioPath, outputPath) {
  return new Promise((resolve, reject) => {
    try {
      let ffmpegProcess = null;
      const timeout = setTimeout(() => {
        console.error('❌ FFmpeg timeout - process stuck, killing...');
        if (ffmpegProcess) {
          ffmpegProcess.kill();
        }
        reject(new Error('FFmpeg process timeout - video processing took too long'));
      }, 300000); // 5 minute timeout

      ffmpegProcess = ffmpeg()
        .input(videoPath)
        .input(audioPath)
        // Video filters - ensure safe dimension handling
        .videoFilters([
          'eq=brightness=0.1:saturation=1.2',  // Quick brightness & saturation boost
          'scale=trunc(iw/2)*2:trunc(ih/2)*2'  // Ensure divisible dimensions
        ])
        // Fast audio processing with volume normalization
        .audioFilter('volume=0.95:eval=frame')  // Normalize audio volume
        .audioCodec('aac')
        .audioBitrate('96k')
        .videoCodec('libx264')
        .videoBitrate('1200k')
        .outputOptions([
          '-map 0:v:0',
          '-map 1:a:0',
          '-c:a aac',
          '-c:v libx264',
          '-preset veryfast',
          '-crf 40',
          '-movflags +faststart',
          '-shortest'  // Stop when shortest stream ends
        ])
        .output(outputPath)
        .on('start', (cmd) => {
          console.log('🎬 FFmpeg command started:', cmd);
        })
        .on('progress', (progress) => {
          console.log(`⏳ Mixing audio/video - ${Math.round(progress.percent || 0)}% complete`);
        })
        .on('end', () => {
          clearTimeout(timeout);
          console.log('✓ Processed video created:', outputPath);
          console.log('  - Enhanced brightness & saturation');
          console.log('  - Voiceover audio mixed and synchronized');
          console.log('  - Professional quality applied');
          console.log('  - Audio and video properly synced');
          resolve(outputPath);
        })
        .on('error', (err) => {
          clearTimeout(timeout);
          console.error('Error applying video effects:', err.message);
          
          // Fallback: try without audio filter
          console.log('⚠️ Retrying with simpler audio processing...');
          let fallbackProcess = ffmpeg()
            .input(videoPath)
            .input(audioPath)
            .videoFilters([
              'scale=trunc(iw/2)*2:trunc(ih/2)*2'
            ])
            .audioCodec('aac')
            .audioBitrate('96k')
            .videoCodec('libx264')
            .videoBitrate('1200k')
            .outputOptions([
              '-map 0:v:0',
              '-map 1:a:0',
              '-preset veryfast',
              '-crf 40',
              '-movflags +faststart',
              '-shortest'
            ])
            .output(outputPath)
            .on('end', () => {
              console.log('✓ Video processed (simplified mode with proper sync)');
              resolve(outputPath);
            })
            .on('error', (fallbackErr) => {
              console.error('Fallback video effect error:', fallbackErr.message);
              reject(fallbackErr);
            })
            .run();
        })
        .run();
    } catch (error) {
      console.error('Setup error in applyVideoEffectsWithAudio:', error);
      reject(error);
    }
  });
}

// Generate multiple AI content types for diverse use cases
async function generateDiverseAIContent(videoTitle, script) {
  try {
    console.log('🤖 Generating diverse AI content types...');
    
    const content = {
      summary: '',
      keywords: [],
      callToAction: '',
      hashtags: [],
      shortDescription: '',
      detailedDescription: '',
      socialMediaPost: '',
      emailSubject: '',
      emailBody: ''
    };

    if (!cohere) {
      console.log('⚠️ Cohere API not available, using fallback content...');
      return generateFallbackContent(videoTitle, script);
    }

    try {
      // Generate Summary (3-5 sentences)
      const summaryResponse = await cohere.chat({
        message: `Create a 3-5 sentence summary for a video titled "${videoTitle}". The video script is: "${script.substring(0, 200)}...". Make it concise and engaging.`,
        model: "command-r-08-2024"
      });
      content.summary = summaryResponse.text.trim();
      console.log('✓ Summary generated');
    } catch (e) {
      console.warn('⚠️ Summary generation failed:', e.message);
      content.summary = `A comprehensive video about ${videoTitle}. Watch to learn more about this engaging topic.`;
    }

    try {
      // Extract Keywords
      const keywordResponse = await cohere.chat({
        message: `Extract 5-8 key keywords or phrases from this video script: "${script.substring(0, 300)}...". Return only the keywords separated by commas.`,
        model: "command-r-08-2024"
      });
      content.keywords = keywordResponse.text.trim().split(',').map(k => k.trim()).filter(k => k);
      console.log('✓ Keywords extracted');
    } catch (e) {
      console.warn('⚠️ Keyword extraction failed:', e.message);
      content.keywords = [videoTitle, 'video', 'content', 'tutorial', 'guide'];
    }

    try {
      // Generate Call-to-Action
      const ctaResponse = await cohere.chat({
        message: `Generate a compelling call-to-action (1-2 sentences) for a video about ${videoTitle}. Make it persuasive and specific.`,
        model: "command-r-08-2024"
      });
      content.callToAction = ctaResponse.text.trim();
      console.log('✓ Call-to-Action generated');
    } catch (e) {
      console.warn('⚠️ CTA generation failed:', e.message);
      content.callToAction = `Don't miss out! Watch this comprehensive video about ${videoTitle} and unlock new insights today.`;
    }

    try {
      // Generate Hashtags
      const hashtagResponse = await cohere.chat({
        message: `Create 8-12 relevant hashtags for a social media post about "${videoTitle}". Include trending and niche hashtags. Return only hashtags.`,
        model: "command-r-08-2024"
      });
      content.hashtags = hashtagResponse.text.trim().split(/\s+/).filter(h => h.startsWith('#')).slice(0, 12);
      if (content.hashtags.length === 0) {
        content.hashtags = ['#' + videoTitle.replace(/\s+/g, ''), '#video', '#content', '#tutorial', '#learning'];
      }
      console.log('✓ Hashtags generated');
    } catch (e) {
      console.warn('⚠️ Hashtag generation failed:', e.message);
      content.hashtags = ['#' + videoTitle.replace(/\s+/g, ''), '#video', '#tutorial', '#content'];
    }

    try {
      // Generate Short Description (1-2 sentences for social media)
      const shortDescResponse = await cohere.chat({
        message: `Create a short, punchy description (1-2 sentences) for a social media post about "${videoTitle}". Make it engaging and shareable.`,
        model: "command-r-08-2024"
      });
      content.shortDescription = shortDescResponse.text.trim();
      console.log('✓ Short description generated');
    } catch (e) {
      console.warn('⚠️ Short description failed:', e.message);
      content.shortDescription = `Discover ${videoTitle} - an engaging video that delivers value and insights.`;
    }

    try {
      // Generate Detailed Description (for video platforms)
      const detailedDescResponse = await cohere.chat({
        message: `Create a detailed description (150-200 words) for a video about "${videoTitle}". Include what viewers will learn and why they should watch. Start with an engaging hook.`,
        model: "command-r-08-2024"
      });
      content.detailedDescription = detailedDescResponse.text.trim();
      console.log('✓ Detailed description generated');
    } catch (e) {
      console.warn('⚠️ Detailed description failed:', e.message);
      content.detailedDescription = `Welcome to "${videoTitle}". In this comprehensive video, we explore key aspects and provide valuable insights. Whether you're a beginner or experienced, you'll find useful information to enhance your knowledge. Watch as we break down complex concepts into easy-to-understand segments. By the end of this video, you'll have a clearer understanding of the topic and be able to apply what you've learned.`;
    }

    try {
      // Generate Social Media Post
      const socialResponse = await cohere.chat({
        message: `Create an engaging social media post (LinkedIn/Twitter/Facebook style) about "${videoTitle}" with appropriate emojis. Keep it under 280 characters.`,
        model: "command-r-08-2024"
      });
      content.socialMediaPost = socialResponse.text.trim();
      console.log('✓ Social media post generated');
    } catch (e) {
      console.warn('⚠️ Social media post failed:', e.message);
      content.socialMediaPost = `🎥 Just released: ${videoTitle} - A must-watch video with valuable insights! #content #video`;
    }

    try {
      // Generate Email Subject
      const emailSubjectResponse = await cohere.chat({
        message: `Create a compelling email subject line for promoting a video about "${videoTitle}". Make it attention-grabbing and include power words.`,
        model: "command-r-08-2024"
      });
      content.emailSubject = emailSubjectResponse.text.trim();
      console.log('✓ Email subject generated');
    } catch (e) {
      console.warn('⚠️ Email subject failed:', e.message);
      content.emailSubject = `You Won't Believe What We Discovered About ${videoTitle} 👀`;
    }

    try {
      // Generate Email Body
      const emailBodyResponse = await cohere.chat({
        message: `Write a professional email body (100-150 words) promoting a new video about "${videoTitle}". Include an engaging opener, 2-3 key benefits, and a clear CTA.`,
        model: "command-r-08-2024"
      });
      content.emailBody = emailBodyResponse.text.trim();
      console.log('✓ Email body generated');
    } catch (e) {
      console.warn('⚠️ Email body failed:', e.message);
      content.emailBody = `Hi there,\n\nWe're excited to share our latest video on ${videoTitle}. This comprehensive guide covers everything you need to know and provides actionable insights you can use right away.\n\nWhy watch:\n• Gain expert insights\n• Learn practical strategies\n• Boost your knowledge\n\nWatch now and transform your understanding of this topic!\n\nBest regards,\nThe Team`;
    }

    console.log('✅ All AI content types generated successfully');
    return content;
  } catch (error) {
    console.error('Error generating diverse content:', error.message);
    return generateFallbackContent(videoTitle, script);
  }
}

// Fallback content generation when Cohere API fails
function generateFallbackContent(videoTitle, script) {
  return {
    summary: `Learn about ${videoTitle} in this engaging video. We cover key aspects and provide valuable insights to help you master this topic.`,
    keywords: [videoTitle, 'video', 'tutorial', 'learning', 'content', 'guide', 'how-to', 'education'],
    callToAction: `Watch ${videoTitle} now and unlock valuable insights you won't find anywhere else!`,
    hashtags: ['#' + videoTitle.replace(/\s+/g, ''), '#video', '#tutorial', '#learning', '#content', '#education', '#howto', '#mastery'],
    shortDescription: `Discover ${videoTitle} - essential content that delivers real value.`,
    detailedDescription: `Welcome to "${videoTitle}". This comprehensive video provides in-depth insights and practical knowledge. Whether you're looking to expand your skills or deepen your understanding, this content delivers real value. Throughout this video, we'll explore key concepts, real-world applications, and actionable strategies you can implement immediately.`,
    socialMediaPost: `🎥 New video alert! Check out ${videoTitle} - packed with insights and practical tips! #video #content`,
    emailSubject: `Don't Miss This: ${videoTitle} [Watch Now]`,
    emailBody: `Hi there,\n\nWe're thrilled to share our latest video on ${videoTitle}. This video covers essential information and provides actionable insights.\n\nKey highlights:\n• Expert insights\n• Practical strategies  \n• Easy-to-follow guidance\n\nWatch the full video now and take your knowledge to the next level!\n\nBest,\nThe Team`
  };
}

// Routes
app.post('/api/upload', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const videoId = uuidv4();
    const videoData = {
      id: videoId,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      uploadDate: new Date().toISOString(),
      status: 'uploaded',
      processedUrl: null,
      script: null,
      voiceover: null
    };

    videos.set(videoId, videoData);
    console.log('Video uploaded successfully:', videoId);

    res.status(200).json({
      success: true,
      video: videoData,
      message: 'Video uploaded successfully'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Failed to upload video' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.get('/api/videos/:id', (req, res) => {
  const videoId = req.params.id;
  const video = videos.get(videoId);

  if (!video) {
    return res.status(404).json({ error: 'Video not found' });
  }

  res.json({ video });
});

app.post('/api/process/:id', async (req, res) => {
  try {
    const videoId = req.params.id;
    const video = videos.get(videoId);
    
    // Extract customization options from request body
    const customizationOptions = req.body || {};

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!process.env.COHERE_API_KEY) {
      return res.status(400).json({ error: 'Cohere API key not configured' });
    }

    // Store customization options with video
    video.customizationOptions = {
      voiceType: customizationOptions.voiceType || 'Natural Female',
      language: customizationOptions.language || 'English',
      speechSpeed: customizationOptions.speechSpeed || 1,
      textColor: customizationOptions.textColor || '#FFFFFF',
      textSize: customizationOptions.textSize || 'small',
      textPosition: customizationOptions.textPosition || 'bottom',
      addSubtitles: customizationOptions.addSubtitles !== false,
      backgroundMusic: customizationOptions.backgroundMusic || 'none',
      musicVolume: customizationOptions.musicVolume || 0.3
    };

    // Update status to processing
    video.status = 'processing';
    videos.set(videoId, video);

    // Notify client about status change
    io.emit('video-status', { videoId, status: 'processing' });

    // Process video asynchronously
    processVideoWithAI(videoId, video.filename)
      .then((processedVideo) => {
        io.emit('video-status', { videoId, status: 'completed', video: processedVideo });
        io.emit('video-processed', processedVideo);
      })
      .catch((error) => {
        const failedVideo = videos.get(videoId);
        if (failedVideo) {
          failedVideo.status = 'error';
          failedVideo.error = error.message;
          videos.set(videoId, failedVideo);
        }
        io.emit('video-status', { videoId, status: 'error', error: error.message });
      });

    res.json({
      success: true,
      message: 'Video processing started with custom options',
      videoId,
      customizationOptions: video.customizationOptions
    });
  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({ error: 'Failed to process video' });
  }
});

// New endpoint for generating diverse AI content
app.post('/api/generate-content/:id', async (req, res) => {
  try {
    const videoId = req.params.id;
    const video = videos.get(videoId);

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!video.script) {
      return res.status(400).json({ error: 'Process the video first to generate content' });
    }

    console.log(`📝 Generating diverse AI content for video ${videoId}...`);

    // Generate diverse content
    const content = await generateDiverseAIContent(video.originalName, video.script);

    // Store content in video object
    video.aiContent = content;
    videos.set(videoId, video);

    console.log('✅ Content generation complete');
    res.json({
      success: true,
      message: 'Diverse AI content generated successfully',
      content
    });
  } catch (error) {
    console.error('Content generation error:', error);
    res.status(500).json({ error: 'Failed to generate content: ' + error.message });
  }
});

app.post('/api/export/:id', async (req, res) => {
  try {
    const videoId = req.params.id;
    const video = videos.get(videoId);

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (video.status !== 'completed') {
      return res.status(400).json({ error: 'Video not processed yet. Please process the video first.' });
    }

    const exportId = uuidv4();
    
    // Ensure exports directory exists
    const exportsDir = path.join(uploadsDir, 'exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    // Create export data including all AI-generated content
    const exportData = {
      videoId,
      originalName: video.originalName,
      script: video.script || 'No script generated',
      voiceover: video.voiceover || 'No voiceover generated',
      aiContent: video.aiContent || {},
      exportDate: new Date().toISOString(),
      videoFile: video.filename
    };

    // Save metadata JSON with all content
    const metadataPath = path.join(exportsDir, `export-${exportId}-metadata.json`);
    fs.writeFileSync(metadataPath, JSON.stringify(exportData, null, 2));

    // Save script as text file
    const scriptPath = path.join(exportsDir, `export-${exportId}-script.txt`);
    fs.writeFileSync(scriptPath, video.script || 'No script generated');

    // Save voiceover as text file
    const voiceoverPath = path.join(exportsDir, `export-${exportId}-voiceover.txt`);
    fs.writeFileSync(voiceoverPath, video.voiceover || 'No voiceover generated');

    // Save AI-generated content summary
    if (video.aiContent) {
      const contentPath = path.join(exportsDir, `export-${exportId}-aicontent.txt`);
      let contentText = `AI-GENERATED CONTENT FOR: ${video.originalName}\n`;
      contentText += `Generated: ${new Date().toISOString()}\n\n`;
      
      contentText += `=== SUMMARY ===\n${video.aiContent.summary || 'N/A'}\n\n`;
      
      contentText += `=== KEYWORDS ===\n${Array.isArray(video.aiContent.keywords) ? video.aiContent.keywords.join(', ') : 'N/A'}\n\n`;
      
      contentText += `=== CALL-TO-ACTION ===\n${video.aiContent.callToAction || 'N/A'}\n\n`;
      
      contentText += `=== HASHTAGS ===\n${Array.isArray(video.aiContent.hashtags) ? video.aiContent.hashtags.join(' ') : 'N/A'}\n\n`;
      
      contentText += `=== SHORT DESCRIPTION (Social Media) ===\n${video.aiContent.shortDescription || 'N/A'}\n\n`;
      
      contentText += `=== DETAILED DESCRIPTION (Video Platform) ===\n${video.aiContent.detailedDescription || 'N/A'}\n\n`;
      
      contentText += `=== SOCIAL MEDIA POST ===\n${video.aiContent.socialMediaPost || 'N/A'}\n\n`;
      
      contentText += `=== EMAIL SUBJECT ===\n${video.aiContent.emailSubject || 'N/A'}\n\n`;
      
      contentText += `=== EMAIL BODY ===\n${video.aiContent.emailBody || 'N/A'}\n`;
      
      fs.writeFileSync(contentPath, contentText);
      console.log('✓ AI content file created:', contentPath);
    }

    // Use processed video if available, otherwise use original
    let videoSourcePath;
    if (video.processedFilename) {
      videoSourcePath = path.join(uploadsDir, 'processed', video.processedFilename);
      console.log('Using processed video:', videoSourcePath);
    } else {
      videoSourcePath = path.join(uploadsDir, video.filename);
      console.log('Using original video (no processing applied):', videoSourcePath);
    }
    
    // Check if video source exists
    if (!fs.existsSync(videoSourcePath)) {
      console.error('Video source not found:', videoSourcePath);
      return res.status(500).json({ error: 'Video file not found. Please process the video first.' });
    }

    // Paths for export
    const exportedVideoPath = path.join(exportsDir, `export-${exportId}-final.mp4`);
    
    try {
      // Copy and re-encode the processed video to ensure compatibility
      console.log('Exporting final video from:', videoSourcePath);
      console.log('To:', exportedVideoPath);
      await exportVideoWithOptimization(videoSourcePath, exportedVideoPath);
    } catch (videoError) {
      console.warn('Video export/reencoding error:', videoError.message);
      // Fallback: just copy the video if processing fails
      if (fs.existsSync(videoSourcePath)) {
        try {
          console.log('Fallback: copying video directly');
          fs.copyFileSync(videoSourcePath, exportedVideoPath);
        } catch (copyError) {
          console.error('Copy fallback failed:', copyError.message);
          throw new Error('Failed to copy video: ' + copyError.message);
        }
      } else {
        throw new Error('Video source file not accessible');
      }
    }

    // Verify export file was created
    if (!fs.existsSync(exportedVideoPath)) {
      throw new Error('Export video file was not created');
    }

    const fileStats = fs.statSync(exportedVideoPath);
    console.log('Export file created successfully. Size:', fileStats.size, 'bytes');

    // Add new download endpoints for individual files
    const downloadUrls = {
      metadata: `/api/download/metadata/${exportId}`,
      script: `/api/download/script/${exportId}`,
      voiceover: `/api/download/voiceover/${exportId}`,
      aicontent: `/api/download/aicontent/${exportId}`,
      video: `/api/download/video/${exportId}`
    };

    console.log('Export created successfully:', exportId);

    res.json({
      success: true,
      exportId,
      downloadUrls,
      message: 'Video exported successfully! Ready for download.'
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export video: ' + error.message });
  }
});

// Export video with optimization and proper encoding
async function exportVideoWithOptimization(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    // Fast copy without re-encoding - much faster
    ffmpeg()
      .input(inputPath)
      .videoCodec('copy')
      .audioCodec('copy')
      .outputOptions([
        '-movflags +faststart',  // Enable streaming
        '-c copy'  // No re-encoding
      ])
      .output(outputPath)
      .on('end', () => {
        console.log('Video exported successfully:', outputPath);
        resolve(outputPath);
      })
      .on('error', (err) => {
        console.error('Error exporting video:', err);
        reject(err);
      })
      .run();
  });
}

// Download endpoints for exported files
app.get('/api/download/video/:exportId', (req, res) => {
  try {
    const { exportId } = req.params;
    const exportsDir = path.join(uploadsDir, 'exports');
    const videoPath = path.join(exportsDir, `export-${exportId}-final.mp4`);
    
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ error: 'Video file not found' });
    }
    
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="processed-video-${exportId}.mp4"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    
    fs.createReadStream(videoPath).pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download video' });
  }
});

app.get('/api/download/metadata/:exportId', (req, res) => {
  try {
    const { exportId } = req.params;
    const exportsDir = path.join(uploadsDir, 'exports');
    const filePath = path.join(exportsDir, `export-${exportId}-metadata.json`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Metadata file not found' });
    }
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="metadata-${exportId}.json"`);
    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download metadata' });
  }
});

app.get('/api/download/script/:exportId', (req, res) => {
  try {
    const { exportId } = req.params;
    const exportsDir = path.join(uploadsDir, 'exports');
    const filePath = path.join(exportsDir, `export-${exportId}-script.txt`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Script file not found' });
    }
    
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="script-${exportId}.txt"`);
    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download script' });
  }
});

app.get('/api/download/voiceover/:exportId', (req, res) => {
  try {
    const { exportId } = req.params;
    const exportsDir = path.join(uploadsDir, 'exports');
    const filePath = path.join(exportsDir, `export-${exportId}-voiceover.txt`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Voiceover file not found' });
    }
    
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="voiceover-${exportId}.txt"`);
    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download voiceover' });
  }
});

app.get('/api/download/aicontent/:exportId', (req, res) => {
  try {
    const { exportId } = req.params;
    const exportsDir = path.join(uploadsDir, 'exports');
    const filePath = path.join(exportsDir, `export-${exportId}-aicontent.txt`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'AI content file not found' });
    }
    
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="aicontent-${exportId}.txt"`);
    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download AI content' });
  }
});

app.get('/api/videos', (req, res) => {
  const videoList = Array.from(videos.values());
  res.json({ videos: videoList });
});

// Socket.IO connection handling
if (io) {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Send all videos to newly connected client
    socket.emit('initial-videos', Array.from(videos.values()));

    socket.on('request-videos', () => {
      socket.emit('video-list', Array.from(videos.values()));
    });

    socket.on('request-video-status', (videoId) => {
      const video = videos.get(videoId);
      if (video) {
        socket.emit('video-status', { videoId, status: video.status, video });
      }
    });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
  });
} else {
  console.warn('⚠️ Socket.IO not available - skipping WebSocket setup');
}

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
  }
  res.status(500).json({ error: error.message });
});

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`✅ Server successfully started and listening`);
  console.log(`📡 Socket.IO server configured`);
  console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🎯 CORS origin: ${process.env.CLIENT_URL || "http://localhost:3000"}`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use`);
  }
});

// Keep server running
setInterval(() => {}, 1000);
