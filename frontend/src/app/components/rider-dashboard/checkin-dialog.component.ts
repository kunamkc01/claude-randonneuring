import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CheckinService } from '../../services/checkin.service';
import { lastValueFrom } from 'rxjs';
import { BrowserMultiFormatReader } from '@zxing/library';

@Component({
  selector: 'app-checkin-dialog',
  templateUrl: './checkin-dialog.component.html',
  styleUrls: ['./checkin-dialog.component.scss']
})
export class CheckinDialogComponent implements OnInit, OnDestroy {
  checkinMethod: 'manual' | 'qr' = 'manual';
  
  // GPS data
  latitude: number | null = null;
  longitude: number | null = null;
  gpsAccuracy: number | null = null;
  loadingGPS = false;
  
  // Selfie data
  selfieFile: File | null = null;
  selfiePreview: string | null = null;
  cameraStream: MediaStream | null = null;
  
  // QR Code data
  qrScanning = false;
  qrResult: string | null = null;
  private codeReader: BrowserMultiFormatReader | null = null;
  
  submitting = false;

  constructor(
    public dialogRef: MatDialogRef<CheckinDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      riderId: string,
      eventId: string,
      controlPoint: any
    },
    private checkinService: CheckinService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    // Auto-capture GPS on load
    this.captureGPS();
  }

  ngOnDestroy() {
    this.stopCamera();
    this.stopQRScanner();
  }

  // ============================================
  // GPS Methods
  // ============================================
  async captureGPS() {
    if (!navigator.geolocation) {
      this.snackBar.open('Geolocation not supported', 'Close', { duration: 3000 });
      return;
    }

    this.loadingGPS = true;
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.latitude = position.coords.latitude;
        this.longitude = position.coords.longitude;
        this.gpsAccuracy = position.coords.accuracy;
        this.loadingGPS = false;
        
        // Verify location is near control point (within 100 meters)
        if (!this.isNearControlPoint()) {
          this.snackBar.open(
            'Warning: You may be too far from the control point',
            'OK',
            { duration: 5000 }
          );
        }
      },
      (error) => {
        console.error('GPS error:', error);
        this.snackBar.open('Unable to get your location', 'Close', { duration: 3000 });
        this.loadingGPS = false;
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  isNearControlPoint(): boolean {
    if (!this.latitude || !this.longitude) return false;
    
    const distance = this.calculateDistance(
      this.latitude,
      this.longitude,
      this.data.controlPoint.latitude,
      this.data.controlPoint.longitude
    );
    
    // Within 100 meters
    return distance <= 0.1;
  }

  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // ============================================
  // Camera/Selfie Methods
  // ============================================
  async startCamera() {
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      
      const video = document.getElementById('camera-preview') as HTMLVideoElement;
      if (video) {
        video.srcObject = this.cameraStream;
      }
    } catch (error) {
      console.error('Camera error:', error);
      this.snackBar.open('Unable to access camera', 'Close', { duration: 3000 });
    }
  }

  stopCamera() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
  }

  captureSelfie() {
    const video = document.getElementById('camera-preview') as HTMLVideoElement;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        if (blob) {
          this.selfieFile = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
          this.selfiePreview = canvas.toDataURL('image/jpeg');
          this.stopCamera();
        }
      }, 'image/jpeg', 0.9);
    }
  }

  onSelfieSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      this.selfieFile = file;
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selfiePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeSelfie() {
    this.selfieFile = null;
    this.selfiePreview = null;
  }

  // ============================================
  // QR Code Methods using @zxing/library
  // ============================================
  async startQRScanner() {
    this.qrScanning = true;
    
    try {
      this.codeReader = new BrowserMultiFormatReader();
      
      const videoElement = document.getElementById('qr-scanner-video') as HTMLVideoElement;
      
      if (videoElement) {
        // Start decoding from video device
        await this.codeReader.decodeFromVideoDevice(
          '', // Use default camera (environment-facing if available)
          videoElement,
          (result, error) => {
            if (result) {
              // QR code detected!
              this.qrResult = result.getText();
              this.validateQRCode(this.qrResult);
              this.stopQRScanner();
            }
            
            // Ignore NotFoundException - it means no QR code in frame yet
            if (error && error.name !== 'NotFoundException') {
              console.error('QR scan error:', error);
            }
          }
        );
        
        this.snackBar.open('Point camera at QR code', 'Close', { duration: 2000 });
      }
    } catch (error) {
      console.error('QR Scanner error:', error);
      this.snackBar.open('Unable to access camera', 'Close', { duration: 3000 });
      this.qrScanning = false;
    }
  }

  stopQRScanner() {
    this.qrScanning = false;
    
    if (this.codeReader) {
      this.codeReader.reset();
      this.codeReader = null;
    }
  }

  validateQRCode(qrData: string) {
    // QR code should contain control point ID
    if (qrData === this.data.controlPoint.id) {
      this.snackBar.open('QR Code verified!', 'Close', { duration: 2000 });
    } else {
      this.snackBar.open('Invalid QR Code for this control point', 'Close', { duration: 3000 });
      this.qrResult = null;
    }
  }

  // ============================================
  // Submit Check-in
  // ============================================
  async submitCheckin() {
    // Validate based on method
    if (this.checkinMethod === 'manual') {
      if (!this.latitude || !this.longitude) {
        this.snackBar.open('GPS location required', 'Close', { duration: 3000 });
        return;
      }
      
      if (!this.selfieFile) {
        this.snackBar.open('Selfie required', 'Close', { duration: 3000 });
        return;
      }
    } else if (this.checkinMethod === 'qr') {
      if (!this.qrResult) {
        this.snackBar.open('Please scan QR code', 'Close', { duration: 3000 });
        return;
      }
      
      if (!this.latitude || !this.longitude) {
        this.snackBar.open('GPS location required', 'Close', { duration: 3000 });
        return;
      }
    }

    this.submitting = true;
    const formData = new FormData();
    
    formData.append('riderId', this.data.riderId);
    formData.append('eventId', this.data.eventId);
    formData.append('controlPointId', this.data.controlPoint.id);
    formData.append('checkinTime', new Date().toISOString());
    formData.append('latitude', this.latitude!.toString());
    formData.append('longitude', this.longitude!.toString());
    
    if (this.selfieFile) {
      formData.append('selfie', this.selfieFile);
    }
    
    if (this.qrResult) {
      formData.append('qrCode', this.qrResult);
    }

    try {
      const result = await lastValueFrom(this.checkinService.createCheckin(formData));
      this.snackBar.open('Check-in successful!', 'Close', { duration: 3000 });
      this.dialogRef.close(result);
    } catch (error) {
      console.error('Check-in error:', error);
      this.snackBar.open('Error submitting check-in', 'Close', { duration: 3000 });
      this.submitting = false;
    }
  }

  close() {
    this.stopCamera();
    this.stopQRScanner();
    this.dialogRef.close();
  }
}