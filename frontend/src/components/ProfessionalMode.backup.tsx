import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  Divider, 
  Grid, 
  IconButton, 
  MenuItem, 
  Select, 
  SelectChangeEvent, 
  TextField, 
  Tooltip, 
  Typography, 
  useTheme, 
  Dialog, 
  DialogActions, 
  DialogContent, 
  DialogContentText, 
  DialogTitle, 
  FormControl, 
  InputLabel, 
  CircularProgress, 
  Snackbar,
  Alert,
  Tabs,
  Tab,
  CardHeader as MuiCardHeader
} from '@mui/material';
import {
  ArrowBack,
  Download,
  Save,
  Movie,
  Image as ImageIcon,
  FormatQuote,
  MusicNote,
  Upload,
  ContentCopy,
  AutoFixHigh,
  Transform,
  FileUpload as FileUploadIcon,
  FileDownload as FileDownloadIcon,
  FormatListBulleted,
  MenuBook,
  AddPhotoAlternate,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Type definitions
interface SnackbarState {
  open: boolean;
  message: string;
}

type WorkMode = 'screenplay' | 'novel';
type ExportFormat = 'pdf' | 'docx' | 'txt' | 'fdx' | 'fountain';

// Types
type WorkMode = 'screenplay' | 'novel';
type ScreenplayType = 'short-film' | 'feature-film' | 'tv-episode';
type NovelType = 'short-story' | 'novelette' | 'novel';
type ExportFormat = 'txt' | 'docx' | 'pdf';

const ProfessionalMode: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  // Refs
  const leftEditorRef = useRef<HTMLTextAreaElement>(null);
  const rightEditorRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [workMode, setWorkMode] = useState<WorkMode>('screenplay');
  const [screenplayType, setScreenplayType] = useState<ScreenplayType>('feature-film');
  const [novelType, setNovelType] = useState<NovelType>('novel');
  const [leftContent, setLeftContent] = useState<string>('');
  const [rightContent, setRightContent] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: '' });
  const [activeTab, setActiveTab] = useState<number>(0);
  
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleWorkModeChange = (event: SelectChangeEvent<WorkMode>) => {
    setWorkMode(event.target.value as WorkMode);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setLeftContent(content);
      setSnackbar({ open: true, message: 'File imported successfully' });
    };
    reader.readAsText(file);
  };
  const [exportDialog, setExportDialog] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('docx');
  const [activeTab, setActiveTab] = useState<number>(0);

  // Constants
  const SCREENPLAY_TYPES = [
    { value: 'short-film', label: 'Short Film (6 pages)', pages: 6 },
    { value: 'feature-film', label: 'Feature Film (50-120 pages)', pages: 50 },
    { value: 'tv-episode', label: 'TV Episode (22-60 pages)', pages: 30 },
  ];

  const NOVEL_TYPES = [
    { value: 'short-story', label: 'Short Story (1,000-7,500 words)', words: 3000 },
    { value: 'novelette', label: 'Novelette (7,500-20,000 words)', words: 10000 },
    { value: 'novel', label: 'Novel (50,000+ words)', words: 50000 },
  ];

  const EXPORT_FORMATS = [
    { value: 'docx', label: 'Word (.docx)' },
    { value: 'pdf', label: 'PDF (.pdf)' },
    { value: 'txt', label: 'Plain Text (.txt)' },
  ];

  useEffect(() => {
    // Auto-focus the left editor when component mounts
    if (leftEditorRef.current) {
      leftEditorRef.current.focus();
    }
  }, []);

  const handleExportFormatChange = (event: SelectChangeEvent) => {
    setExportFormat(event.target.value);
  };

  // File handling
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setLeftContent(content);
      setSnackbar({ open: true, message: 'File imported successfully!' });
    };
    reader.readAsText(file);
  };

  const handleExport = async () => {
    if (!rightContent.trim()) {
      setSnackbar({ open: true, message: 'No content to export' });
      return;
    }

    // In a real app, this would call your backend to generate the file
    const blob = new Blob([rightContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `writer-ai-${workMode}-${new Date().toISOString().slice(0, 10)}.${exportFormat}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setSnackbar({ open: true, message: 'Export started!' });
  };

  // Content generation
  const handleGenerate = () => {
    if (!leftContent.trim()) {
      setSnackbar({ open: true, message: 'Please enter some content or import a file' });
      return;
    }

    setIsGenerating(true);
    
    // Simulate API call
    setTimeout(() => {
      // In a real app, this would be an API call to your backend
      const generatedContent = `Generated ${workMode} content based on: ${leftContent.substring(0, 100)}...`;
      setRightContent(generatedContent);
      setIsGenerating(false);
    }, 2000);
  };

  const handleConvert = useCallback((): void => {
    if (!leftContent.trim()) {
      setSnackbar({ open: true, message: 'Please enter some content to convert' });
      return;
    }

    setIsGenerating(true);
    
    // Simulate API call for conversion
    setTimeout(() => {
      const convertedContent = `Converted ${workMode === 'screenplay' ? 'screenplay to novel' : 'novel to screenplay'}: ${leftContent.substring(0, 100)}...`;
      setRightContent(convertedContent);
      setIsGenerating(false);
    }, 2000);
  };

  const handleEnhance = useCallback((): void => {
    if (!leftContent.trim()) {
      setSnackbar({ open: true, message: 'Please enter some content to enhance' });
      return;
    }

    setIsGenerating(true);
    
    // Simulate API call for enhancement
    setTimeout(() => {
      const enhancedContent = `Enhanced ${workMode} content: ${leftContent}\n\n[Enhanced with improved dialogue, descriptions, and formatting]`;
      setRightContent(enhancedContent);
      setIsGenerating(false);
    }, 2000);
  };

  return (
    <Box sx={{ p: 3, height: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange}
          sx={{ minHeight: 'auto' }}
        >
          <Tab label="Editor" icon={<MenuBook />} iconPosition="start" />
          <Tab label="Characters" icon={<FormatListBulleted />} iconPosition="start" />
          <Tab label="Scenes" icon={<Movie />} iconPosition="start" />
        </Tabs>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Work Mode</InputLabel>
            <Select
              value={workMode}
              label="Work Mode"
              onChange={handleWorkModeChange}
            >
              <MenuItem value="screenplay">Screenplay</MenuItem>
              <MenuItem value="novel">Novel</MenuItem>
            </Select>
          </FormControl>
          
          <input
            accept=".txt,.docx,.fountain,.fdx"
            style={{ display: 'none' }}
            id="import-button-file"
            type="file"
            onChange={handleImport}
          />
          <label htmlFor="import-button-file">
            <Button 
              variant="outlined" 
              component="span"
              startIcon={<FileUpload />}
            >
              Import
            </Button>
          </label>
          
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleGenerate}
            disabled={isGenerating}
            startIcon={<AutoFixHigh />}
          >
            Generate
          </Button>
        </Box>
      </Box>

      <Box sx={{ flex: 1, display: 'flex', gap: 2, minHeight: 0 }}>
        {/* Left Editor */}
        <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <CardHeader 
            title="Your Content"
            action={
              <Tooltip title="Clear content">
                <IconButton onClick={() => setLeftContent('')} disabled={isGenerating}>
                  <Refresh />
                </IconButton>
              </Tooltip>
            }
            sx={{ 
              bgcolor: 'background.default',
              py: 1,
              '& .MuiCardHeader-title': { fontSize: '1rem' } 
            }}
          />
          <Divider />
          <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 0, '&:last-child': { pb: 0 } }}>
            <TextField
              inputRef={leftEditorRef}
              fullWidth
              multiline
              variant="outlined"
              value={leftContent}
              onChange={(e) => setLeftContent(e.target.value)}
              disabled={isGenerating}
              sx={{
                flexGrow: 1,
                '& .MuiInputBase-root': {
                  height: '100%',
                  alignItems: 'flex-start',
                  bgcolor: 'background.paper',
                },
                '& .MuiInputBase-input': {
                  height: '100% !important',
                  overflow: 'auto !important',
                  resize: 'none',
                  lineHeight: 1.6,
                  fontFamily: workMode === 'screenplay' ? 'Courier Prime, monospace' : 'inherit',
                  fontSize: workMode === 'screenplay' ? '0.9rem' : '1rem',
                },
              }}
              placeholder={
                workMode === 'screenplay' 
                  ? 'FADE IN:\n\nINT. LOCATION - DAY\n\nCharacter actions go here.\n\nCHARACTER\nDialogue goes here.\n\n' 
                  : 'Chapter 1\n\nYour story begins here...\n\n'
              }
            />
          </CardContent>
        </Card>

        {/* Right Editor */}
        <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <CardHeader 
            title="AI Enhanced Content"
            action={
              <Box>
                <Tooltip title="Copy to clipboard">
                  <IconButton 
                    onClick={() => {
                      navigator.clipboard.writeText(rightContent);
                      setSnackbar({ open: true, message: 'Copied to clipboard' });
                    }}
                    disabled={!rightContent || isGenerating}
                  >
                    <ContentCopy />
                  </IconButton>
                </Tooltip>
              </Box>
            }
            sx={{ 
              bgcolor: 'background.default',
              py: 1,
              '& .MuiCardHeader-title': { fontSize: '1rem' } 
            }}
          />
          <Divider />
          <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 0, '&:last-child': { pb: 0 } }}>
            <TextField
              inputRef={rightEditorRef}
              fullWidth
              multiline
              variant="outlined"
              value={rightContent}
              onChange={(e) => setRightContent(e.target.value)}
              disabled={isGenerating}
              sx={{
                flexGrow: 1,
                '& .MuiInputBase-root': {
                  height: '100%',
                  alignItems: 'flex-start',
                  bgcolor: 'background.paper',
                },
                '& .MuiInputBase-input': {
                  height: '100% !important',
                  overflow: 'auto !important',
                  resize: 'none',
                  lineHeight: 1.6,
                  fontFamily: workMode === 'screenplay' ? 'Courier Prime, monospace' : 'inherit',
                  fontSize: workMode === 'screenplay' ? '0.9rem' : '1rem',
                },
              }}
              placeholder={
                isGenerating 
                  ? 'Generating your content...' 
                  : 'Your generated content will appear here. Write a prompt and click the generate button to get started.'
              }
            />
          </CardContent>
        </Card>
      </Box>

      {/* Action Buttons */}
      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<FormatQuote />}
          onClick={handleEnhance}
          disabled={isGenerating || !leftContent.trim()}
        >
          Enhance
        </Button>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={handleConvert}
          disabled={isGenerating || !leftContent.trim()}
        >
          Convert to {workMode === 'screenplay' ? 'Novel' : 'Screenplay'}
        </Button>
        <Button
          variant="contained"
          color="primary"
          startIcon={<FileDownload />}
          onClick={() => setExportDialog(true)}
          disabled={isGenerating || !rightContent.trim()}
        >
          Export
        </Button>
      </Box>

      {/* Loading Overlay */}
      {isGenerating && (
        <Box sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          bgcolor: 'rgba(0,0,0,0.5)',
          zIndex: 9999,
        }}>
          <CircularProgress />
        </Box>
      )}

      {/* Export Dialog */}
      <Dialog open={exportDialog} onClose={() => setExportDialog(false)}>
        <DialogTitle>Export Content</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Choose the format you'd like to export your work in:
          </DialogContentText>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Format</InputLabel>
            <Select
              value={exportFormat}
              label="Format"
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
            >
              {EXPORT_FORMATS.map((format) => (
                <MenuItem key={format.value} value={format.value}>
                  {format.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExportDialog(false)}>Cancel</Button>
          <Button onClick={handleExport} variant="contained">
            Export
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity="info"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ProfessionalMode;
