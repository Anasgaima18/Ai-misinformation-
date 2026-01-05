/**
 * Email Service Configuration
 * Enterprise-grade email service with templates and queue support
 */

const nodemailer = require('nodemailer');
const path = require('path');
const logger = require('../utils/logger');

// ============================================================================
// Email Configuration
// ============================================================================

const emailConfig = {
  // SMTP Configuration (use environment variables in production)
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
  
  // Default sender
  defaultFrom: process.env.EMAIL_FROM || 'AI Misinformation Reviewer <noreply@misinforeview.com>',
  
  // App info for templates
  appName: 'AI Misinformation Reviewer',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  supportEmail: process.env.SUPPORT_EMAIL || 'support@misinforeview.com',
};

// ============================================================================
// Transporter Setup
// ============================================================================

let transporter;

const initializeTransporter = () => {
  // For development, use ethereal email (fake SMTP)
  if (process.env.NODE_ENV !== 'production' && !process.env.SMTP_HOST) {
    // Create test account
    nodemailer.createTestAccount().then(account => {
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: account.user,
          pass: account.pass,
        },
      });
      logger.info('📧 Email: Using Ethereal test account');
    }).catch(err => {
      logger.warn('Email: Could not create Ethereal account, emails will be logged only');
    });
  } else {
    // Production transporter
    transporter = nodemailer.createTransport(emailConfig.smtp);
    
    // Verify connection
    transporter.verify()
      .then(() => logger.info('📧 Email: SMTP connection verified'))
      .catch(err => logger.error('Email: SMTP verification failed', err));
  }
};

// Initialize on module load
initializeTransporter();

// ============================================================================
// Email Templates
// ============================================================================

const templates = {
  /**
   * Email verification template
   */
  emailVerification: (data) => ({
    subject: `Verify your email - ${emailConfig.appName}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verification</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #e1e1e1; }
    .button { display: inline-block; background: #667eea; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .button:hover { background: #5a6fd6; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .code { background: #e1e1e1; padding: 10px 20px; font-family: monospace; font-size: 18px; letter-spacing: 3px; border-radius: 4px; display: inline-block; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔐 ${emailConfig.appName}</h1>
    </div>
    <div class="content">
      <h2>Verify Your Email Address</h2>
      <p>Hello ${data.name || 'there'},</p>
      <p>Thank you for registering. Please verify your email address to complete your account setup.</p>
      <p style="text-align: center;">
        <a href="${data.verificationUrl}" class="button">Verify Email</a>
      </p>
      <p>Or copy this link:</p>
      <p style="word-break: break-all; background: #f0f0f0; padding: 10px; border-radius: 4px; font-size: 14px;">
        ${data.verificationUrl}
      </p>
      <p>This link will expire in ${data.expiresIn || '24 hours'}.</p>
      <p>If you didn't create an account, please ignore this email.</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${emailConfig.appName}. All rights reserved.</p>
      <p>Questions? Contact us at ${emailConfig.supportEmail}</p>
    </div>
  </div>
</body>
</html>
    `,
    text: `
Verify Your Email Address

Hello ${data.name || 'there'},

Thank you for registering with ${emailConfig.appName}. Please verify your email address by clicking the link below:

${data.verificationUrl}

This link will expire in ${data.expiresIn || '24 hours'}.

If you didn't create an account, please ignore this email.

---
${emailConfig.appName}
${emailConfig.supportEmail}
    `,
  }),

  /**
   * Password reset template
   */
  passwordReset: (data) => ({
    subject: `Reset your password - ${emailConfig.appName}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #e1e1e1; }
    .button { display: inline-block; background: #f5576c; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 4px; margin: 15px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔑 Password Reset</h1>
    </div>
    <div class="content">
      <h2>Reset Your Password</h2>
      <p>Hello ${data.name || 'there'},</p>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <p style="text-align: center;">
        <a href="${data.resetUrl}" class="button">Reset Password</a>
      </p>
      <p>Or copy this link:</p>
      <p style="word-break: break-all; background: #f0f0f0; padding: 10px; border-radius: 4px; font-size: 14px;">
        ${data.resetUrl}
      </p>
      <div class="warning">
        <strong>⚠️ Important:</strong> This link will expire in ${data.expiresIn || '1 hour'}. 
        If you didn't request this reset, please ignore this email or contact support immediately.
      </div>
      <p>For security, this request was received from:</p>
      <ul>
        <li>IP Address: ${data.ipAddress || 'Unknown'}</li>
        <li>Time: ${new Date().toUTCString()}</li>
      </ul>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${emailConfig.appName}. All rights reserved.</p>
      <p>Questions? Contact us at ${emailConfig.supportEmail}</p>
    </div>
  </div>
</body>
</html>
    `,
    text: `
Reset Your Password

Hello ${data.name || 'there'},

We received a request to reset your password for ${emailConfig.appName}.

Click the link below to reset your password:
${data.resetUrl}

This link will expire in ${data.expiresIn || '1 hour'}.

If you didn't request this reset, please ignore this email or contact support immediately.

---
${emailConfig.appName}
${emailConfig.supportEmail}
    `,
  }),

  /**
   * Security alert template
   */
  securityAlert: (data) => ({
    subject: `🚨 Security Alert - ${emailConfig.appName}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Security Alert</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #e1e1e1; }
    .alert-box { background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 4px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚨 Security Alert</h1>
    </div>
    <div class="content">
      <h2>${data.alertType || 'Security Notice'}</h2>
      <p>Hello ${data.name || 'there'},</p>
      <div class="alert-box">
        <strong>Alert:</strong> ${data.message}
      </div>
      <p><strong>Details:</strong></p>
      <ul>
        <li>Time: ${data.timestamp || new Date().toUTCString()}</li>
        <li>IP Address: ${data.ipAddress || 'Unknown'}</li>
        <li>Location: ${data.location || 'Unknown'}</li>
        <li>Device: ${data.device || 'Unknown'}</li>
      </ul>
      <p>If this was you, no action is needed. If you don't recognize this activity, please:</p>
      <ol>
        <li>Change your password immediately</li>
        <li>Enable two-factor authentication</li>
        <li>Review your active sessions</li>
        <li>Contact support if needed</li>
      </ol>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${emailConfig.appName}. All rights reserved.</p>
      <p>Questions? Contact us at ${emailConfig.supportEmail}</p>
    </div>
  </div>
</body>
</html>
    `,
    text: `
Security Alert - ${data.alertType || 'Security Notice'}

Hello ${data.name || 'there'},

${data.message}

Details:
- Time: ${data.timestamp || new Date().toUTCString()}
- IP Address: ${data.ipAddress || 'Unknown'}
- Location: ${data.location || 'Unknown'}
- Device: ${data.device || 'Unknown'}

If this was you, no action is needed. If you don't recognize this activity:
1. Change your password immediately
2. Enable two-factor authentication
3. Review your active sessions
4. Contact support if needed

---
${emailConfig.appName}
${emailConfig.supportEmail}
    `,
  }),

  /**
   * 2FA setup confirmation
   */
  twoFactorEnabled: (data) => ({
    subject: `Two-Factor Authentication Enabled - ${emailConfig.appName}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #e1e1e1; }
    .success-box { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 4px; margin: 15px 0; }
    .backup-codes { background: #f0f0f0; padding: 15px; font-family: monospace; border-radius: 4px; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ 2FA Enabled</h1>
    </div>
    <div class="content">
      <h2>Two-Factor Authentication is Now Active</h2>
      <p>Hello ${data.name || 'there'},</p>
      <div class="success-box">
        <strong>✅ Success!</strong> Two-factor authentication has been enabled on your account.
      </div>
      <p>Your account is now more secure. You'll need to enter a verification code from your authenticator app each time you log in.</p>
      ${data.backupCodes ? `
      <h3>🔑 Backup Codes</h3>
      <p><strong>Important:</strong> Save these backup codes in a secure place. Each code can only be used once.</p>
      <div class="backup-codes">
        ${data.backupCodes.map(code => `<div>${code}</div>`).join('')}
      </div>
      ` : ''}
      <p>If you didn't enable 2FA, please contact support immediately.</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${emailConfig.appName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `,
    text: `
Two-Factor Authentication is Now Active

Hello ${data.name || 'there'},

Two-factor authentication has been successfully enabled on your account.

Your account is now more secure. You'll need to enter a verification code from your authenticator app each time you log in.

${data.backupCodes ? `
Backup Codes (save these in a secure place):
${data.backupCodes.join('\n')}
` : ''}

If you didn't enable 2FA, please contact support immediately.

---
${emailConfig.appName}
    `,
  }),

  /**
   * Welcome email
   */
  welcome: (data) => ({
    subject: `Welcome to ${emailConfig.appName}! 🎉`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 28px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #e1e1e1; }
    .button { display: inline-block; background: #667eea; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; }
    .feature { padding: 15px 0; border-bottom: 1px solid #e1e1e1; }
    .feature:last-child { border-bottom: none; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to ${emailConfig.appName}! 🎉</h1>
    </div>
    <div class="content">
      <h2>Hello ${data.name || 'there'}!</h2>
      <p>Thank you for joining ${emailConfig.appName}. We're excited to have you on board!</p>
      
      <h3>🚀 Getting Started</h3>
      <div class="feature">
        <strong>📝 Submit Reports</strong>
        <p>Report potential misinformation you encounter online.</p>
      </div>
      <div class="feature">
        <strong>🔍 AI-Powered Analysis</strong>
        <p>Our advanced NLP models analyze content for misinformation patterns.</p>
      </div>
      <div class="feature">
        <strong>📊 Real-Time Dashboard</strong>
        <p>Track reports and see analytics in real-time.</p>
      </div>
      
      <p style="text-align: center; margin-top: 30px;">
        <a href="${emailConfig.appUrl}/dashboard" class="button">Go to Dashboard</a>
      </p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${emailConfig.appName}. All rights reserved.</p>
      <p>Questions? Contact us at ${emailConfig.supportEmail}</p>
    </div>
  </div>
</body>
</html>
    `,
    text: `
Welcome to ${emailConfig.appName}!

Hello ${data.name || 'there'}!

Thank you for joining ${emailConfig.appName}. We're excited to have you on board!

Getting Started:
- Submit Reports: Report potential misinformation you encounter online
- AI-Powered Analysis: Our advanced NLP models analyze content
- Real-Time Dashboard: Track reports and see analytics

Visit your dashboard: ${emailConfig.appUrl}/dashboard

---
${emailConfig.appName}
${emailConfig.supportEmail}
    `,
  }),
};

// ============================================================================
// Email Service Class
// ============================================================================

class EmailService {
  constructor() {
    this.queue = [];
    this.processing = false;
  }

  /**
   * Send email using template
   */
  async sendTemplate(templateName, to, data) {
    const template = templates[templateName];
    if (!template) {
      throw new Error(`Email template '${templateName}' not found`);
    }

    const { subject, html, text } = template(data);
    return this.send({ to, subject, html, text });
  }

  /**
   * Send raw email
   */
  async send({ to, subject, html, text, attachments = [] }) {
    const mailOptions = {
      from: emailConfig.defaultFrom,
      to,
      subject,
      html,
      text,
      attachments,
    };

    // Log in development
    if (process.env.NODE_ENV !== 'production') {
      logger.info(`📧 Email to ${to}: ${subject}`);
    }

    // If no transporter (dev without SMTP), just log
    if (!transporter) {
      logger.warn('Email: No transporter available, logging email only');
      logger.debug('Email content:', { to, subject });
      return { messageId: 'logged-only', preview: null };
    }

    try {
      const result = await transporter.sendMail(mailOptions);
      
      // Get preview URL for Ethereal
      const previewUrl = nodemailer.getTestMessageUrl(result);
      if (previewUrl) {
        logger.info(`📧 Email preview: ${previewUrl}`);
      }

      logger.info(`📧 Email sent to ${to}`, { messageId: result.messageId });
      return { messageId: result.messageId, preview: previewUrl };
    } catch (error) {
      logger.error('Email send failed', { to, subject, error: error.message });
      throw error;
    }
  }

  /**
   * Send verification email
   */
  async sendVerificationEmail(to, name, token) {
    const verificationUrl = `${emailConfig.appUrl}/verify-email?token=${token}`;
    return this.sendTemplate('emailVerification', to, {
      name,
      verificationUrl,
      expiresIn: '24 hours',
    });
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(to, name, token, ipAddress) {
    const resetUrl = `${emailConfig.appUrl}/reset-password?token=${token}`;
    return this.sendTemplate('passwordReset', to, {
      name,
      resetUrl,
      ipAddress,
      expiresIn: '1 hour',
    });
  }

  /**
   * Send security alert
   */
  async sendSecurityAlert(to, name, alertType, message, details = {}) {
    return this.sendTemplate('securityAlert', to, {
      name,
      alertType,
      message,
      ...details,
    });
  }

  /**
   * Send 2FA enabled confirmation
   */
  async send2FAEnabledEmail(to, name, backupCodes) {
    return this.sendTemplate('twoFactorEnabled', to, {
      name,
      backupCodes,
    });
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(to, name) {
    return this.sendTemplate('welcome', to, { name });
  }
}

// Export singleton
const emailService = new EmailService();

module.exports = emailService;
module.exports.templates = templates;
module.exports.emailConfig = emailConfig;
