import React, { useState, useRef, useCallback } from 'react';
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  Divider, 
  IconButton, 
  MenuItem, 
  Select, 
  SelectChangeEvent, 
  TextField, 
  Typography, 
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
  Tab
} from '@mui/material';
import {
  ContentCopy,
  FileUpload as FileUploadIcon,
  FileDownload as FileDownloadIcon,
  FormatListBulleted,
  MenuBook,
  Movie,
  Refresh as RefreshIcon,
  FormatQuote,
  AutoFixHigh,
  Transform
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

// Type definitions
interface SnackbarState {
  open: boolean;
  message: string;
  severity?: 'success' | 'error' | 'warning' | 'info';
}

type WorkMode = 'screenplay' | 'novel';
type ExportFormat = 'pdf' | 'docx' | 'txt' | 'fdx' | 'fountain';
type ScreenplayType = 'short-film' | 'feature-film' | 'tv-episode';
type NovelType = 'short-story' | 'novella' | 'novel';

const ProfessionalMode: React.FC = () => {
  // State management
  const [leftContent, setLeftContent] = useState<string>('');
  const [rightContent, setRightContent] = useState<string>('');
  const [workMode, setWorkMode] = useState<WorkMode>('screenplay');
  const [screenplayType, setScreenplayType] = useState<ScreenplayType>('feature-film');
  const [novelType, setNovelType] = useState<NovelType>('novel');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [exportDialog, setExportDialog] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [snackbar, setSnackbar] = useState<SnackbarState>({ 
    open: false, 
    message: '',
    severity: 'info'
  });
  const [activeTab, setActiveTab] = useState<number>(0);
  
  // Refs
  const leftEditorRef = useRef<HTMLTextAreaElement>(null);
  const rightEditorRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Constants
  const SCREENPLAY_TYPES = [
    { value: 'short-film', label: 'Short Film' },
    { value: 'feature-film', label: 'Feature Film' },
    { value: 'tv-episode', label: 'TV Episode' },
  ];

  const NOVEL_TYPES = [
    { value: 'short-story', label: 'Short Story' },
    { value: 'novella', label: 'Novella' },
    { value: 'novel', label: 'Novel' },
  ];

  const EXPORT_FORMATS = [
    { value: 'pdf', label: 'PDF' },
    { value: 'docx', label: 'Word (DOCX)' },
    { value: 'txt', label: 'Text (TXT)' },
    { value: 'fdx', label: 'Final Draft (FDX)' },
    { value: 'fountain', label: 'Fountain' },
  ];

  // Handlers
  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleWorkModeChange = (event: SelectChangeEvent<WorkMode>) => {
    setWorkMode(event.target.value as WorkMode);
  };

  const handleScreenplayTypeChange = (event: SelectChangeEvent<ScreenplayType>) => {
    setScreenplayType(event.target.value as ScreenplayType);
  };

  const handleNovelTypeChange = (event: SelectChangeEvent<NovelType>) => {
    setNovelType(event.target.value as NovelType);
  };

  const handleExportFormatChange = (event: SelectChangeEvent<ExportFormat>) => {
    setExportFormat(event.target.value as ExportFormat);
  };

  const handleSnackbarClose = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setLeftContent(content);
      showSnackbar('File imported successfully', 'success');
    };
    reader.readAsText(file);
  };

  const showSnackbar = (message: string, severity: SnackbarState['severity'] = 'info') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleGenerate = useCallback(async () => {
    if (!leftContent.trim()) {
      showSnackbar('Please enter some content or import a file', 'warning');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      const generatedContent = `Generated ${workMode} content based on: ${leftContent.substring(0, 100)}...`;
      setRightContent(generatedContent);
      showSnackbar('Content generated successfully', 'success');
    } catch (error) {
      console.error('Generation failed:', error);
      showSnackbar('Failed to generate content', 'error');
    } finally {
      setIsGenerating(false);
    }
  }, [leftContent, workMode]);

  const handleConvert = useCallback(async () => {
    if (!leftContent.trim()) {
      showSnackbar('Please enter some content to convert', 'warning');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Simulate API call for conversion
      await new Promise(resolve => setTimeout(resolve, 1500));
      const convertedContent = `Converted ${workMode === 'screenplay' ? 'screenplay to novel' : 'novel to screenplay'}: ${leftContent.substring(0, 100)}...`;
      setRightContent(convertedContent);
      showSnackbar('Content converted successfully', 'success');
    } catch (error) {
      console.error('Conversion failed:', error);
      showSnackbar('Failed to convert content', 'error');
    } finally {
      setIsGenerating(false);
    }
  }, [leftContent, workMode]);

  const handleEnhance = useCallback(async () => {
    if (!leftContent.trim()) {
      showSnackbar('Please enter some content to enhance', 'warning');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Simulate API call for enhancement
      await new Promise(resolve => setTimeout(resolve, 1500));
      const enhancedContent = `Enhanced ${workMode} content: ${leftContent}\n\n[Enhanced with improved dialogue, descriptions, and formatting]`;
      setRightContent(enhancedContent);
      showSnackbar('Content enhanced successfully', 'success');
    } catch (error) {
      console.error('Enhancement failed:', error);
      showSnackbar('Failed to enhance content', 'error');
    } finally {
      setIsGenerating(false);
    }
  }, [leftContent, workMode]);

  const handleExport = useCallback(async () => {
    if (!rightContent.trim()) {
      showSnackbar('No content to export', 'warning');
      return;
    }

    try {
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

      showSnackbar('Export started!', 'success');
      setExportDialog(false);
    } catch (error) {
      console.error('Export failed:', error);
      showSnackbar('Export failed. Please try again.', 'error');
    }
  }, [rightContent, workMode, exportFormat]);

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showSnackbar('Copied to clipboard!', 'success');
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', p: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button
            variant="outlined"
            onClick={() => navigate(-1)}
          >
            Back
          </Button>
          <Typography variant="h5">Professional Writing Mode</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setExportDialog(true)}
            startIcon={<FileDownloadIcon />}
          >
            Export
          </Button>
        </Box>
      </Box>

      {/* Mode Selection */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <FormControl sx={{ minWidth: 200 }} size="small">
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

        {workMode === 'screenplay' ? (
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Screenplay Type</InputLabel>
            <Select
              value={screenplayType}
              label="Screenplay Type"
              onChange={handleScreenplayTypeChange}
            >
              {SCREENPLAY_TYPES.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        ) : (
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>Novel Type</InputLabel>
            <Select
              value={novelType}
              label="Novel Type"
              onChange={handleNovelTypeChange}
            >
              {NOVEL_TYPES.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Box>

      {/* Main Content */}
      <Box sx={{ display: 'flex', flex: 1, gap: 2, overflow: 'hidden' }}>
        {/* Left Panel - Editor */}
        <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <CardHeader
            title={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h6">Your Content</Typography>
                <input
                  type="file"
                  accept=".txt,.docx,.fountain,.fdx"
                  style={{ display: 'none' }}
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <IconButton
                  size="small"
                  onClick={() => fileInputRef.current?.click()}
                  title="Import File"
                >
                  <FileUploadIcon fontSize="small" />
                </IconButton>
              </Box>
            }
          />
          <Divider />
          <CardContent sx={{ flex: 1, overflow: 'auto' }}>
            <TextField
              inputRef={leftEditorRef}
              multiline
              fullWidth
              minRows={20}
              maxRows={20}
              value={leftContent}
              onChange={(e) => setLeftContent(e.target.value)}
              placeholder={`Enter your ${workMode} content here...`}
              variant="outlined"
              sx={{ height: '100%' }}
              InputProps={{
                style: {
                  height: '100%',
                  alignItems: 'flex-start',
                  fontFamily: workMode === 'screenplay' ? 'Courier New, monospace' : 'inherit',
                },
              }}
            />
          </CardContent>
        </Card>

        {/* Right Panel - Generated Content */}
        <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <CardHeader
            title={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h6">Generated Content</Typography>
                <IconButton
                  size="small"
                  onClick={() => handleCopyToClipboard(rightContent)}
                  disabled={!rightContent}
                  title="Copy to Clipboard"
                >
                  <ContentCopy fontSize="small" />
                </IconButton>
              </Box>
            }
          />
          <Divider />
          <CardContent sx={{ flex: 1, overflow: 'auto' }}>
            <TextField
              inputRef={rightEditorRef}
              multiline
              fullWidth
              minRows={20}
              maxRows={20}
              value={rightContent}
              onChange={(e) => setRightContent(e.target.value)}
              placeholder="Generated content will appear here..."
              variant="outlined"
              sx={{
                height: '100%',
                '& .MuiOutlinedInput-root': {
                  height: '100%',
                  alignItems: 'flex-start',
                  fontFamily: workMode === 'screenplay' ? 'Courier New, monospace' : 'inherit',
                },
              }}
              InputProps={{
                readOnly: false,
              }}
            />
          </CardContent>
        </Card>
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 2 }}>
        <Button
          variant="contained"
          color="primary"
          onClick={handleGenerate}
          disabled={isGenerating}
          startIcon={isGenerating ? <CircularProgress size={20} /> : <AutoFixHigh />}
        >
          {isGenerating ? 'Generating...' : 'Generate'}
        </Button>
        <Button
          variant="outlined"
          onClick={handleConvert}
          disabled={isGenerating || !leftContent}
          startIcon={isGenerating ? <CircularProgress size={20} /> : <Transform />}
        >
          {isGenerating ? 'Converting...' : 'Convert Format'}
        </Button>
        <Button
          variant="outlined"
          onClick={handleEnhance}
          disabled={isGenerating || !leftContent}
          startIcon={isGenerating ? <CircularProgress size={20} /> : <AutoFixHigh />}
        >
          {isGenerating ? 'Enhancing...' : 'Enhance'}
        </Button>
      </Box>

      {/* Export Dialog */}
      <Dialog open={exportDialog} onClose={() => setExportDialog(false)}>
        <DialogTitle>Export Content</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Choose the format to export your content:
          </DialogContentText>
          <FormControl fullWidth>
            <InputLabel>Export Format</InputLabel>
            <Select
              value={exportFormat}
              label="Export Format"
              onChange={handleExportFormatChange}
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
          <Button onClick={handleExport} variant="contained" color="primary">
            Export
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleSnackbarClose} 
          severity={snackbar.severity || 'info'}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ProfessionalMode;
