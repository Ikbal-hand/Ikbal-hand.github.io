using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PortfolioStudio
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new StudioForm());
        }
    }

    internal sealed class StudioForm : Form
    {
        private readonly Color _bgDark = Color.FromArgb(13, 13, 15);
        private readonly Color _panelDark = Color.FromArgb(20, 20, 23);
        private readonly Color _inputDark = Color.FromArgb(9, 9, 11);
        private readonly Color _borderDark = Color.FromArgb(42, 42, 48);
        private readonly Color _redAccent = Color.FromArgb(225, 29, 46);
        private readonly Color _textPrimary = Color.FromArgb(250, 250, 250);
        private readonly Color _textMuted = Color.FromArgb(161, 161, 170);

        private readonly string _repoRoot;
        private readonly string _localConfigPath;
        private readonly string _sshKeyPath;
        private readonly string _sshPubPath;
        private readonly string _sshConfigPath;
        private readonly HttpClient _http = new HttpClient();
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();

        private Process _devServerProc;
        private System.Windows.Forms.Timer _statusTimer;

        // Header & Tab 1: CMS & Publish
        private Label _lblServerStatus;
        private Label _lblRemoteUrl;
        private Button _btnStartServer;
        private Button _btnStopServer;
        private TextBox _txtGitStatus;
        private TextBox _txtCommitMsg;
        private TextBox _txtLog;

        // Tab 2: SSH & GitHub
        private Label _lblSshStatus;
        private TextBox _txtSshPubKey;
        private TextBox _txtSshRemoteUrl;

        // Tab 3: AI Agent
        private TextBox _txtGeminiKey;
        private ComboBox _cmbCollection;
        private TextBox _txtSlug;
        private TextBox _txtAiPrompt;
        private Button _btnGenerateAi;

        public StudioForm()
        {
            _repoRoot = ResolveRepoRoot();
            _localConfigPath = Path.Combine(_repoRoot, ".portfolio-studio.local.json");
            string sshDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                ".ssh"
            );
            _sshKeyPath = Path.Combine(sshDir, "id_ed25519_portfolio");
            _sshPubPath = _sshKeyPath + ".pub";
            _sshConfigPath = Path.Combine(sshDir, "config");

            InitializeWindow();
            LoadLocalConfig();
            RefreshAllState();
        }

        private string ResolveRepoRoot()
        {
            string dir = AppDomain.CurrentDomain.BaseDirectory;
            for (int i = 0; i < 4; i++)
            {
                if (File.Exists(Path.Combine(dir, "package.json")) &&
                    File.Exists(Path.Combine(dir, "keystatic.config.ts")))
                {
                    return dir;
                }
                DirectoryInfo parent = Directory.GetParent(dir.TrimEnd('\\'));
                if (parent == null) break;
                dir = parent.FullName;
            }
            return AppDomain.CurrentDomain.BaseDirectory;
        }

        private void InitializeWindow()
        {
            Text = "Ikbal Portfolio Studio — CMS, SSH & AI Agent";
            Size = new Size(980, 720);
            MinimumSize = new Size(880, 620);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = _bgDark;
            ForeColor = _textPrimary;
            Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);

            try
            {
                string ico = Path.Combine(_repoRoot, "desktop-app", "app.ico");
                if (File.Exists(ico)) Icon = new Icon(ico);
            }
            catch { }

            // Top Banner
            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 58;
            header.BackColor = _panelDark;
            header.Padding = new Padding(16, 10, 16, 10);

            Label title = new Label();
            title.Text = "IKBAL.DEV  //  PORTFOLIO STUDIO";
            title.Font = new Font("Segoe UI", 13f, FontStyle.Bold);
            title.ForeColor = _textPrimary;
            title.AutoSize = true;
            title.Location = new Point(16, 10);

            Label sub = new Label();
            sub.Text = _repoRoot;
            sub.Font = new Font("Consolas", 8.5f, FontStyle.Regular);
            sub.ForeColor = _textMuted;
            sub.AutoSize = true;
            sub.Location = new Point(17, 34);

            _lblServerStatus = new Label();
            _lblServerStatus.Text = "CHECKING :4321...";
            _lblServerStatus.Font = new Font("Consolas", 9f, FontStyle.Bold);
            _lblServerStatus.ForeColor = _textMuted;
            _lblServerStatus.AutoSize = true;
            _lblServerStatus.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            _lblServerStatus.Location = new Point(770, 20);

            header.Controls.Add(title);
            header.Controls.Add(sub);
            header.Controls.Add(_lblServerStatus);

            // Tabs
            TabControl tabs = new TabControl();
            tabs.Dock = DockStyle.Fill;
            tabs.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            tabs.Padding = new Point(14, 6);

            TabPage tabCms = BuildCmsTab();
            TabPage tabSsh = BuildSshTab();
            TabPage tabAi = BuildAiTab();

            tabs.TabPages.Add(tabCms);
            tabs.TabPages.Add(tabSsh);
            tabs.TabPages.Add(tabAi);

            // Bottom Live Log
            Panel logPanel = new Panel();
            logPanel.Dock = DockStyle.Bottom;
            logPanel.Height = 165;
            logPanel.BackColor = _panelDark;
            logPanel.Padding = new Padding(12, 6, 12, 10);

            Label lblLog = new Label();
            lblLog.Text = "ACTIVITY & COMMAND LOG";
            lblLog.Font = new Font("Consolas", 8.5f, FontStyle.Bold);
            lblLog.ForeColor = _redAccent;
            lblLog.Dock = DockStyle.Top;
            lblLog.Height = 20;

            _txtLog = new TextBox();
            _txtLog.Dock = DockStyle.Fill;
            _txtLog.Multiline = true;
            _txtLog.ReadOnly = true;
            _txtLog.ScrollBars = ScrollBars.Vertical;
            _txtLog.BackColor = _inputDark;
            _txtLog.ForeColor = Color.FromArgb(212, 212, 216);
            _txtLog.BorderStyle = BorderStyle.FixedSingle;
            _txtLog.Font = new Font("Consolas", 8.8f, FontStyle.Regular);

            logPanel.Controls.Add(_txtLog);
            logPanel.Controls.Add(lblLog);

            Controls.Add(tabs);
            Controls.Add(logPanel);
            Controls.Add(header);

            _statusTimer = new System.Windows.Forms.Timer();
            _statusTimer.Interval = 3000;
            _statusTimer.Tick += delegate { UpdateServerStatusBadge(); };
            _statusTimer.Start();

            FormClosing += delegate { StopDevServer(); };
        }

        private TabPage BuildCmsTab()
        {
            TabPage page = new TabPage("  CMS & Publish  ");
            page.BackColor = _bgDark;
            page.Padding = new Padding(14);

            // Row 1: Server & Browser Shortcuts
            GroupBox grpServer = CreateDarkGroup("1. Local Keystatic CMS & Preview Server", 14, 14, 920, 95);

            _btnStartServer = CreateAccentButton("Start CMS Server", 16, 30, 150, 36);
            _btnStartServer.Click += delegate { StartDevServer(); };

            _btnStopServer = CreateDarkButton("Stop Server", 174, 30, 115, 36);
            _btnStopServer.Click += delegate { StopDevServer(); };

            Button btnKeystatic = CreateDarkButton("Open Keystatic CMS", 305, 30, 165, 36);
            btnKeystatic.Click += delegate { OpenUrl("http://localhost:4321/keystatic"); };

            Button btnPreview = CreateDarkButton("Open Local Preview", 478, 30, 155, 36);
            btnPreview.Click += delegate { OpenUrl("http://localhost:4321/"); };

            Button btnLive = CreateDarkButton("Open Live Site", 641, 30, 135, 36);
            btnLive.Click += delegate { OpenUrl("https://ikbal-hand.github.io/"); };

            Button btnVsCode = CreateDarkButton("VS Code", 784, 30, 116, 36);
            btnVsCode.Click += delegate { LaunchShellTool("code.cmd", "."); };

            grpServer.Controls.AddRange(new Control[] {
                _btnStartServer, _btnStopServer, btnKeystatic, btnPreview, btnLive, btnVsCode
            });

            // Row 2: Git Changes & 1-Click Publish
            GroupBox grpGit = CreateDarkGroup("2. Local Changes & Publish to GitHub", 14, 120, 920, 290);

            _lblRemoteUrl = new Label();
            _lblRemoteUrl.Text = "Remote: loading...";
            _lblRemoteUrl.Font = new Font("Consolas", 8.5f);
            _lblRemoteUrl.ForeColor = _textMuted;
            _lblRemoteUrl.Location = new Point(16, 26);
            _lblRemoteUrl.Size = new Size(760, 20);

            Button btnRefreshGit = CreateDarkButton("Refresh", 790, 22, 110, 28);
            btnRefreshGit.Click += delegate { RefreshGitStatusAsync(); };

            _txtGitStatus = new TextBox();
            _txtGitStatus.Location = new Point(16, 54);
            _txtGitStatus.Size = new Size(884, 120);
            _txtGitStatus.Multiline = true;
            _txtGitStatus.ReadOnly = true;
            _txtGitStatus.ScrollBars = ScrollBars.Vertical;
            _txtGitStatus.BackColor = _inputDark;
            _txtGitStatus.ForeColor = _textPrimary;
            _txtGitStatus.BorderStyle = BorderStyle.FixedSingle;
            _txtGitStatus.Font = new Font("Consolas", 9f);

            Label lblCommit = new Label();
            lblCommit.Text = "Commit Message:";
            lblCommit.ForeColor = _textMuted;
            lblCommit.Location = new Point(16, 186);
            lblCommit.AutoSize = true;

            _txtCommitMsg = new TextBox();
            _txtCommitMsg.Location = new Point(16, 208);
            _txtCommitMsg.Size = new Size(575, 28);
            _txtCommitMsg.BackColor = _inputDark;
            _txtCommitMsg.ForeColor = _textPrimary;
            _txtCommitMsg.BorderStyle = BorderStyle.FixedSingle;
            _txtCommitMsg.Font = new Font("Segoe UI", 10f);
            _txtCommitMsg.Text = "chore: update portfolio content";

            Button btnAiCommit = CreateDarkButton("AI Commit Msg", 600, 205, 130, 32);
            btnAiCommit.Click += async delegate { await GenerateAiCommitMessageAsync(); };

            Button btnBuild = CreateDarkButton("Verify Build", 738, 205, 162, 32);
            btnBuild.Click += async delegate { await RunBuildCheckAsync(); };

            Button btnPublish = CreateAccentButton("Publish to GitHub (Add + Commit + Push)", 16, 245, 884, 34);
            btnPublish.Click += async delegate { await PublishToGitHubAsync(); };

            grpGit.Controls.AddRange(new Control[] {
                _lblRemoteUrl, btnRefreshGit, _txtGitStatus, lblCommit,
                _txtCommitMsg, btnAiCommit, btnBuild, btnPublish
            });

            page.Controls.Add(grpServer);
            page.Controls.Add(grpGit);
            return page;
        }

        private TabPage BuildSshTab()
        {
            TabPage page = new TabPage("  SSH & GitHub  ");
            page.BackColor = _bgDark;
            page.Padding = new Padding(14);

            GroupBox grpKey = CreateDarkGroup("1. SSH Key (ed25519) for Passwordless Git Push", 14, 14, 920, 255);

            _lblSshStatus = new Label();
            _lblSshStatus.Text = "Checking SSH key...";
            _lblSshStatus.Font = new Font("Consolas", 9f, FontStyle.Bold);
            _lblSshStatus.ForeColor = _textMuted;
            _lblSshStatus.Location = new Point(16, 28);
            _lblSshStatus.Size = new Size(880, 22);

            Button btnGenSsh = CreateAccentButton("Generate SSH Key (ed25519)", 16, 58, 220, 34);
            btnGenSsh.Click += delegate { GenerateSshKey(); };

            Button btnCopyPub = CreateDarkButton("Copy Public Key", 244, 58, 150, 34);
            btnCopyPub.Click += delegate { CopyPublicKey(); };

            Button btnOpenGhSsh = CreateDarkButton("Open GitHub SSH Settings", 402, 58, 210, 34);
            btnOpenGhSsh.Click += delegate { OpenUrl("https://github.com/settings/ssh/new"); };

            Button btnTestSsh = CreateDarkButton("Test SSH Connection", 620, 58, 180, 34);
            btnTestSsh.Click += async delegate { await TestSshConnectionAsync(); };

            _txtSshPubKey = new TextBox();
            _txtSshPubKey.Location = new Point(16, 104);
            _txtSshPubKey.Size = new Size(884, 130);
            _txtSshPubKey.Multiline = true;
            _txtSshPubKey.ReadOnly = true;
            _txtSshPubKey.BackColor = _inputDark;
            _txtSshPubKey.ForeColor = _textPrimary;
            _txtSshPubKey.BorderStyle = BorderStyle.FixedSingle;
            _txtSshPubKey.Font = new Font("Consolas", 9f);

            grpKey.Controls.AddRange(new Control[] {
                _lblSshStatus, btnGenSsh, btnCopyPub, btnOpenGhSsh, btnTestSsh, _txtSshPubKey
            });

            GroupBox grpRemote = CreateDarkGroup("2. Repository SSH Remote (Ready for Ikbal-hand or ball-hand)", 14, 282, 920, 120);

            Label lblRem = new Label();
            lblRem.Text = "Git SSH Remote URL:";
            lblRem.ForeColor = _textMuted;
            lblRem.Location = new Point(16, 30);
            lblRem.AutoSize = true;

            _txtSshRemoteUrl = new TextBox();
            _txtSshRemoteUrl.Location = new Point(16, 54);
            _txtSshRemoteUrl.Size = new Size(650, 30);
            _txtSshRemoteUrl.BackColor = _inputDark;
            _txtSshRemoteUrl.ForeColor = _textPrimary;
            _txtSshRemoteUrl.BorderStyle = BorderStyle.FixedSingle;
            _txtSshRemoteUrl.Font = new Font("Consolas", 9.5f);
            _txtSshRemoteUrl.Text = "git@github.com:Ikbal-hand/Ikbal-hand.github.io.git";

            Button btnSetRemote = CreateAccentButton("Switch Origin to SSH", 678, 52, 222, 32);
            btnSetRemote.Click += async delegate { await SwitchOriginToSshAsync(); };

            grpRemote.Controls.AddRange(new Control[] { lblRem, _txtSshRemoteUrl, btnSetRemote });

            page.Controls.Add(grpKey);
            page.Controls.Add(grpRemote);
            return page;
        }

        private TabPage BuildAiTab()
        {
            TabPage page = new TabPage("  AI Agent (Gemini)  ");
            page.BackColor = _bgDark;
            page.Padding = new Padding(14);

            GroupBox grpKey = CreateDarkGroup("1. Gemini API Key (Saved Locally Only — Gitignored)", 14, 14, 920, 92);

            _txtGeminiKey = new TextBox();
            _txtGeminiKey.Location = new Point(16, 36);
            _txtGeminiKey.Size = new Size(520, 28);
            _txtGeminiKey.UseSystemPasswordChar = true;
            _txtGeminiKey.BackColor = _inputDark;
            _txtGeminiKey.ForeColor = _textPrimary;
            _txtGeminiKey.BorderStyle = BorderStyle.FixedSingle;
            _txtGeminiKey.Font = new Font("Consolas", 9.5f);

            Button btnSaveKey = CreateAccentButton("Save Key", 548, 34, 120, 32);
            btnSaveKey.Click += delegate { SaveLocalConfig(); AppendLog("[AI] Gemini API key saved locally."); };

            Button btnGetKey = CreateDarkButton("Get Free Key (AI Studio)", 678, 34, 222, 32);
            btnGetKey.Click += delegate { OpenUrl("https://aistudio.google.com/apikey"); };

            grpKey.Controls.AddRange(new Control[] { _txtGeminiKey, btnSaveKey, btnGetKey });

            GroupBox grpGen = CreateDarkGroup("2. AI Draft Generator -> Save Directly to Keystatic CMS", 14, 118, 920, 290);

            Label lblCol = new Label();
            lblCol.Text = "Target Collection:";
            lblCol.ForeColor = _textMuted;
            lblCol.Location = new Point(16, 30);
            lblCol.AutoSize = true;

            _cmbCollection = new ComboBox();
            _cmbCollection.Location = new Point(16, 52);
            _cmbCollection.Size = new Size(340, 28);
            _cmbCollection.DropDownStyle = ComboBoxStyle.DropDownList;
            _cmbCollection.BackColor = _inputDark;
            _cmbCollection.ForeColor = _textPrimary;
            _cmbCollection.Items.AddRange(new object[] {
                "Blog Post (src/content/posts)",
                "Store Product / Service (src/content/catalog)",
                "Project Case Study (src/content/projects)"
            });
            _cmbCollection.SelectedIndex = 0;

            Label lblSlug = new Label();
            lblSlug.Text = "Filename Slug (optional):";
            lblSlug.ForeColor = _textMuted;
            lblSlug.Location = new Point(376, 30);
            lblSlug.AutoSize = true;

            _txtSlug = new TextBox();
            _txtSlug.Location = new Point(376, 52);
            _txtSlug.Size = new Size(524, 28);
            _txtSlug.BackColor = _inputDark;
            _txtSlug.ForeColor = _textPrimary;
            _txtSlug.BorderStyle = BorderStyle.FixedSingle;
            _txtSlug.Font = new Font("Consolas", 9.5f);

            Label lblPrompt = new Label();
            lblPrompt.Text = "Describe what the AI Agent should write (ID or EN):";
            lblPrompt.ForeColor = _textMuted;
            lblPrompt.Location = new Point(16, 92);
            lblPrompt.AutoSize = true;

            _txtAiPrompt = new TextBox();
            _txtAiPrompt.Location = new Point(16, 114);
            _txtAiPrompt.Size = new Size(884, 114);
            _txtAiPrompt.Multiline = true;
            _txtAiPrompt.ScrollBars = ScrollBars.Vertical;
            _txtAiPrompt.BackColor = _inputDark;
            _txtAiPrompt.ForeColor = _textPrimary;
            _txtAiPrompt.BorderStyle = BorderStyle.FixedSingle;
            _txtAiPrompt.Font = new Font("Segoe UI", 9.5f);
            _txtAiPrompt.Text = "Buatkan artikel teknis singkat tentang cara mengamankan API Express.js dari serangan brute-force dan XSS.";

            _btnGenerateAi = CreateAccentButton("Generate & Save Draft to CMS", 16, 240, 280, 34);
            _btnGenerateAi.Click += async delegate { await GenerateAiDraftAsync(); };

            Button btnOpenCmsAfter = CreateDarkButton("Open Keystatic CMS to Review", 308, 240, 240, 34);
            btnOpenCmsAfter.Click += delegate { OpenUrl("http://localhost:4321/keystatic"); };

            grpGen.Controls.AddRange(new Control[] {
                lblCol, _cmbCollection, lblSlug, _txtSlug, lblPrompt,
                _txtAiPrompt, _btnGenerateAi, btnOpenCmsAfter
            });

            page.Controls.Add(grpKey);
            page.Controls.Add(grpGen);
            return page;
        }

        private GroupBox CreateDarkGroup(string title, int x, int y, int w, int h)
        {
            GroupBox g = new GroupBox();
            g.Text = title;
            g.Location = new Point(x, y);
            g.Size = new Size(w, h);
            g.BackColor = _panelDark;
            g.ForeColor = _textPrimary;
            g.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            return g;
        }

        private Button CreateAccentButton(string text, int x, int y, int w, int h)
        {
            Button b = new Button();
            b.Text = text;
            b.Location = new Point(x, y);
            b.Size = new Size(w, h);
            b.BackColor = _redAccent;
            b.ForeColor = Color.White;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderSize = 0;
            b.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            b.Cursor = Cursors.Hand;
            return b;
        }

        private Button CreateDarkButton(string text, int x, int y, int w, int h)
        {
            Button b = new Button();
            b.Text = text;
            b.Location = new Point(x, y);
            b.Size = new Size(w, h);
            b.BackColor = Color.FromArgb(28, 28, 34);
            b.ForeColor = _textPrimary;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderColor = _borderDark;
            b.FlatAppearance.BorderSize = 1;
            b.Font = new Font("Segoe UI", 9f, FontStyle.Regular);
            b.Cursor = Cursors.Hand;
            return b;
        }

        private void AppendLog(string line)
        {
            if (InvokeRequired)
            {
                BeginInvoke(new Action<string>(AppendLog), line);
                return;
            }
            string ts = DateTime.Now.ToString("HH:mm:ss");
            _txtLog.AppendText(string.Format("[{0}] {1}{2}", ts, line, Environment.NewLine));
        }

        private void RefreshAllState()
        {
            UpdateServerStatusBadge();
            RefreshSshUi();
            RefreshGitStatusAsync();
        }

        private bool IsPortOpen(int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult res = client.BeginConnect("127.0.0.1", port, null, null);
                    bool ok = res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(220));
                    if (ok && client.Connected)
                    {
                        client.EndConnect(res);
                        return true;
                    }
                }
            }
            catch { }
            return false;
        }

        private void UpdateServerStatusBadge()
        {
            bool running = IsPortOpen(4321);
            if (running)
            {
                _lblServerStatus.Text = "CMS SERVER: RUNNING (:4321)";
                _lblServerStatus.ForeColor = Color.FromArgb(74, 222, 128);
            }
            else
            {
                _lblServerStatus.Text = "CMS SERVER: STOPPED";
                _lblServerStatus.ForeColor = _textMuted;
            }
        }

        private void StartDevServer()
        {
            if (IsPortOpen(4321))
            {
                AppendLog("[CMS] Port 4321 is already running.");
                UpdateServerStatusBadge();
                return;
            }

            try
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = "cmd.exe";
                psi.Arguments = "/c npm.cmd run dev";
                psi.WorkingDirectory = _repoRoot;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;

                _devServerProc = new Process();
                _devServerProc.StartInfo = psi;
                _devServerProc.OutputDataReceived += delegate (object s, DataReceivedEventArgs e)
                {
                    if (!string.IsNullOrEmpty(e.Data)) AppendLog("[astro] " + e.Data);
                };
                _devServerProc.ErrorDataReceived += delegate (object s, DataReceivedEventArgs e)
                {
                    if (!string.IsNullOrEmpty(e.Data)) AppendLog("[astro] " + e.Data);
                };
                _devServerProc.Start();
                _devServerProc.BeginOutputReadLine();
                _devServerProc.BeginErrorReadLine();
                AppendLog("[CMS] Started local Astro + Keystatic server on http://localhost:4321");
            }
            catch (Exception ex)
            {
                AppendLog("[CMS ERROR] " + ex.Message);
            }
        }

        private void StopDevServer()
        {
            if (_devServerProc != null)
            {
                try
                {
                    if (!_devServerProc.HasExited)
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = "taskkill.exe",
                            Arguments = string.Format("/PID {0} /T /F", _devServerProc.Id),
                            UseShellExecute = false,
                            CreateNoWindow = true
                        });
                        AppendLog("[CMS] Stopped managed local server.");
                    }
                }
                catch { }
                _devServerProc = null;
            }
            UpdateServerStatusBadge();
        }

        private void OpenUrl(string url)
        {
            try
            {
                Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            }
            catch (Exception ex)
            {
                AppendLog("[OPEN ERROR] " + ex.Message);
            }
        }

        private void LaunchShellTool(string exe, string args)
        {
            try
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = exe,
                    Arguments = args,
                    WorkingDirectory = _repoRoot,
                    UseShellExecute = true
                });
            }
            catch (Exception ex)
            {
                AppendLog("[TOOL ERROR] " + ex.Message);
            }
        }

        private async Task<CommandResult> RunCommandAsync(string exe, string args)
        {
            return await Task.Run(delegate
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = exe;
                psi.Arguments = args;
                psi.WorkingDirectory = _repoRoot;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                psi.StandardOutputEncoding = Encoding.UTF8;
                psi.StandardErrorEncoding = Encoding.UTF8;

                using (Process p = Process.Start(psi))
                {
                    string stdout = p.StandardOutput.ReadToEnd();
                    string stderr = p.StandardError.ReadToEnd();
                    p.WaitForExit();
                    return new CommandResult
                    {
                        ExitCode = p.ExitCode,
                        Output = (stdout + "\n" + stderr).Trim()
                    };
                }
            });
        }

        private async void RefreshGitStatusAsync()
        {
            CommandResult remote = await RunCommandAsync("git", "remote get-url origin");
            CommandResult status = await RunCommandAsync("git", "status --short");

            _lblRemoteUrl.Text = "Remote: " + (string.IsNullOrEmpty(remote.Output) ? "(not configured)" : remote.Output);
            _txtGitStatus.Text = string.IsNullOrEmpty(status.Output)
                ? "Working tree clean — no pending changes."
                : status.Output;
        }

        private async Task RunBuildCheckAsync()
        {
            AppendLog("[BUILD] Running npm.cmd run build...");
            CommandResult res = await RunCommandAsync("cmd.exe", "/c npm.cmd run build");
            AppendLog(res.ExitCode == 0 ? "[BUILD] Build succeeded!" : "[BUILD FAILED]\n" + res.Output);
        }

        private async Task PublishToGitHubAsync()
        {
            string msg = _txtCommitMsg.Text.Trim();
            if (string.IsNullOrEmpty(msg)) msg = "chore: update portfolio content";

            AppendLog("[PUBLISH] Staging changes...");
            CommandResult addRes = await RunCommandAsync("git", "add -A");
            if (addRes.ExitCode != 0)
            {
                AppendLog("[GIT ADD ERROR] " + addRes.Output);
                return;
            }

            CommandResult stRes = await RunCommandAsync("git", "status --short");
            if (string.IsNullOrEmpty(stRes.Output))
            {
                AppendLog("[PUBLISH] Nothing to commit. Pushing existing commits if any...");
            }
            else
            {
                string escaped = msg.Replace("\"", "'");
                CommandResult commitRes = await RunCommandAsync("git", string.Format("commit -m \"{0}\"", escaped));
                AppendLog("[COMMIT] " + commitRes.Output);
                if (commitRes.ExitCode != 0) return;
            }

            AppendLog("[PUSH] Pushing to origin/main...");
            CommandResult pushRes = await RunCommandAsync("git", "push -u origin main");
            AppendLog(pushRes.ExitCode == 0
                ? "[PUBLISH] Pushed cleanly! GitHub Actions will deploy in ~1 minute."
                : "[PUSH ERROR] " + pushRes.Output);

            RefreshGitStatusAsync();
        }

        private void RefreshSshUi()
        {
            if (File.Exists(_sshPubPath))
            {
                _lblSshStatus.Text = "SSH KEY READY: " + _sshPubPath;
                _lblSshStatus.ForeColor = Color.FromArgb(74, 222, 128);
                _txtSshPubKey.Text = File.ReadAllText(_sshPubPath).Trim();
            }
            else
            {
                _lblSshStatus.Text = "NO PORTFOLIO SSH KEY YET — Click 'Generate SSH Key (ed25519)'";
                _lblSshStatus.ForeColor = _textMuted;
                _txtSshPubKey.Text = "";
            }
        }

        private void GenerateSshKey()
        {
            try
            {
                string sshDir = Path.GetDirectoryName(_sshKeyPath);
                if (!Directory.Exists(sshDir)) Directory.CreateDirectory(sshDir);

                if (File.Exists(_sshKeyPath))
                {
                    DialogResult ask = MessageBox.Show(
                        "Portfolio SSH key already exists. Keep existing key?",
                        "SSH Key Exists",
                        MessageBoxButtons.YesNo,
                        MessageBoxIcon.Information
                    );
                    if (ask == DialogResult.Yes)
                    {
                        EnsureSshConfig();
                        RefreshSshUi();
                        return;
                    }
                    File.Delete(_sshKeyPath);
                    if (File.Exists(_sshPubPath)) File.Delete(_sshPubPath);
                }

                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = "ssh-keygen.exe";
                psi.Arguments = string.Format("-t ed25519 -C \"ikbalhand13@gmail.com\" -f \"{0}\" -N \"\"", _sshKeyPath);
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                using (Process p = Process.Start(psi))
                {
                    p.WaitForExit();
                }

                EnsureSshConfig();
                RefreshSshUi();
                AppendLog("[SSH] Generated ed25519 key & updated ~/.ssh/config. Copy public key to GitHub!");
            }
            catch (Exception ex)
            {
                AppendLog("[SSH ERROR] " + ex.Message);
            }
        }

        private void EnsureSshConfig()
        {
            string block = string.Format(
                "Host github.com{0}  HostName github.com{0}  User git{0}  IdentityFile {1}{0}  IdentitiesOnly yes{0}",
                Environment.NewLine,
                _sshKeyPath.Replace("\\", "/")
            );

            if (!File.Exists(_sshConfigPath))
            {
                File.WriteAllText(_sshConfigPath, block, new UTF8Encoding(false));
                return;
            }

            string existing = File.ReadAllText(_sshConfigPath);
            if (!existing.Contains("id_ed25519_portfolio"))
            {
                File.WriteAllText(_sshConfigPath, existing.TrimEnd() + Environment.NewLine + Environment.NewLine + block, new UTF8Encoding(false));
            }
        }

        private void CopyPublicKey()
        {
            if (string.IsNullOrEmpty(_txtSshPubKey.Text))
            {
                AppendLog("[SSH] Generate SSH key first.");
                return;
            }
            Clipboard.SetText(_txtSshPubKey.Text);
            AppendLog("[SSH] Public key copied to clipboard! Paste it at GitHub -> SSH and GPG keys.");
        }

        private async Task TestSshConnectionAsync()
        {
            AppendLog("[SSH] Testing git@github.com...");
            CommandResult res = await RunCommandAsync("ssh.exe", "-T -o BatchMode=yes -o StrictHostKeyChecking=accept-new git@github.com");
            AppendLog("[SSH RESULT] " + res.Output);
        }

        private async Task SwitchOriginToSshAsync()
        {
            string url = _txtSshRemoteUrl.Text.Trim();
            if (string.IsNullOrEmpty(url)) return;
            CommandResult res = await RunCommandAsync("git", string.Format("remote set-url origin \"{0}\"", url));
            AppendLog(res.ExitCode == 0 ? "[GIT] Origin switched to: " + url : "[GIT ERROR] " + res.Output);
            RefreshGitStatusAsync();
        }

        private void LoadLocalConfig()
        {
            try
            {
                if (!File.Exists(_localConfigPath)) return;
                Dictionary<string, object> data = _json.Deserialize<Dictionary<string, object>>(File.ReadAllText(_localConfigPath));
                if (data != null && data.ContainsKey("geminiApiKey") && data["geminiApiKey"] != null)
                {
                    _txtGeminiKey.Text = data["geminiApiKey"].ToString();
                }
            }
            catch { }
        }

        private void SaveLocalConfig()
        {
            Dictionary<string, string> data = new Dictionary<string, string>();
            data["geminiApiKey"] = _txtGeminiKey.Text.Trim();
            File.WriteAllText(_localConfigPath, _json.Serialize(data), new UTF8Encoding(false));
        }

        private async Task<string> CallGeminiAsync(string prompt)
        {
            string apiKey = _txtGeminiKey.Text.Trim();
            if (string.IsNullOrEmpty(apiKey))
            {
                throw new InvalidOperationException("Gemini API Key is empty. Paste your key in the 'AI Agent (Gemini)' tab.");
            }

            Dictionary<string, object> part = new Dictionary<string, object>();
            part["text"] = prompt;

            Dictionary<string, object> inputObj = new Dictionary<string, object>();
            inputObj["parts"] = new object[] { part };

            Dictionary<string, object> body = new Dictionary<string, object>();
            body["model"] = "gemini-3.6-flash";
            body["input"] = inputObj;

            string jsonBody = _json.Serialize(body);
            HttpRequestMessage req = new HttpRequestMessage(
                HttpMethod.Post,
                "https://generativelanguage.googleapis.com/v1beta/interactions"
            );
            req.Headers.Add("x-goog-api-key", apiKey);
            req.Content = new StringContent(jsonBody, Encoding.UTF8, "application/json");

            HttpResponseMessage resp = await _http.SendAsync(req);
            string respText = await resp.Content.ReadAsStringAsync();
            if (!resp.IsSuccessStatusCode)
            {
                throw new Exception(string.Format("Gemini HTTP {0}: {1}", (int)resp.StatusCode, respText));
            }

            Dictionary<string, object> parsed = _json.Deserialize<Dictionary<string, object>>(respText);
            StringBuilder sb = new StringBuilder();
            if (parsed != null && parsed.ContainsKey("outputs") && parsed["outputs"] is ArrayList)
            {
                ArrayList outputs = (ArrayList)parsed["outputs"];
                foreach (object o in outputs)
                {
                    Dictionary<string, object> item = o as Dictionary<string, object>;
                    if (item == null) continue;
                    if (item.ContainsKey("text") && item["text"] != null)
                    {
                        sb.AppendLine(item["text"].ToString());
                    }
                    else if (item.ContainsKey("parts") && item["parts"] is ArrayList)
                    {
                        foreach (object pObj in (ArrayList)item["parts"])
                        {
                            Dictionary<string, object> pDict = pObj as Dictionary<string, object>;
                            if (pDict != null && pDict.ContainsKey("text") && pDict["text"] != null)
                            {
                                sb.AppendLine(pDict["text"].ToString());
                            }
                        }
                    }
                }
            }
            return sb.ToString().Trim();
        }

        private async Task GenerateAiCommitMessageAsync()
        {
            try
            {
                CommandResult st = await RunCommandAsync("git", "status --short");
                if (string.IsNullOrEmpty(st.Output))
                {
                    AppendLog("[AI] Working tree is clean.");
                    return;
                }
                AppendLog("[AI] Generating commit message via Gemini 3.6 Flash...");
                string prompt = "Write a single-line conventional git commit message (e.g. feat: ..., content: ..., fix: ...) under 72 chars for these changes. Return ONLY the commit message:\n\n" + st.Output;
                string result = await CallGeminiAsync(prompt);
                string firstLine = result.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries)[0].Trim('"', '`', ' ');
                _txtCommitMsg.Text = firstLine;
                AppendLog("[AI] Commit message ready: " + firstLine);
            }
            catch (Exception ex)
            {
                AppendLog("[AI ERROR] " + ex.Message);
            }
        }

        private async Task GenerateAiDraftAsync()
        {
            string userIdea = _txtAiPrompt.Text.Trim();
            if (string.IsNullOrEmpty(userIdea)) return;

            _btnGenerateAi.Enabled = false;
            try
            {
                AppendLog("[AI] Drafting content via Gemini 3.6 Flash...");
                int idx = _cmbCollection.SelectedIndex;
                string folder = "posts";
                string schemaHint = "YAML frontmatter keys: title, excerpt, publishedDate (YYYY-MM-DD), category (Engineering|Architecture|Cybersecurity|Career), readingTime (e.g. 4 min read), draft (true), tags (YAML list).";

                if (idx == 1)
                {
                    folder = "catalog";
                    schemaHint = "YAML frontmatter keys: title, kind (product|service), tagline, price (e.g. Rp 1.500.000), priceNote (e.g. Per project), badge, available (true), featured (true), order (10), features (YAML list of 4 short items), ctaLabel (Order via WhatsApp), orderUrl (\"\").";
                }
                else if (idx == 2)
                {
                    folder = "projects";
                    schemaHint = "YAML frontmatter keys: title, tagline, category (saas|web|mobile|freelance|security|ml), status (Production|Active|Completed|Research), featured (true), order (10), period, role, client, techStack (YAML list), liveUrl (\"\"), repoUrl (https://github.com/Ikbal-hand).";
                }

                string today = DateTime.Now.ToString("yyyy-MM-dd");
                string fullPrompt = string.Format(
                    "Generate a complete Keystatic Markdown file starting with --- YAML frontmatter --- followed by well-structured Markdown sections. Today's date is {0}. {1} Do NOT wrap the output in ```markdown code fences. Request:\n{2}",
                    today,
                    schemaHint,
                    userIdea
                );

                string content = await CallGeminiAsync(fullPrompt);
                content = Regex.Replace(content, @"^```[a-zA-Z]*\s*", "");
                content = Regex.Replace(content, @"\s*```$", "").Trim() + Environment.NewLine;

                string slug = _txtSlug.Text.Trim();
                if (string.IsNullOrEmpty(slug))
                {
                    Match m = Regex.Match(content, @"(?m)^title:\s*(.+)$");
                    string raw = m.Success ? m.Groups[1].Value : "ai-draft-" + DateTime.Now.ToString("yyyyMMdd-HHmmss");
                    slug = Regex.Replace(raw.ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
                }
                if (string.IsNullOrEmpty(slug)) slug = "ai-draft";

                string targetDir = Path.Combine(_repoRoot, "src", "content", folder);
                if (!Directory.Exists(targetDir)) Directory.CreateDirectory(targetDir);
                string targetFile = Path.Combine(targetDir, slug + ".md");
                File.WriteAllText(targetFile, content, new UTF8Encoding(false));

                AppendLog("[AI] Draft saved: " + targetFile);
                RefreshGitStatusAsync();
            }
            catch (Exception ex)
            {
                AppendLog("[AI ERROR] " + ex.Message);
            }
            finally
            {
                _btnGenerateAi.Enabled = true;
            }
        }
    }

    internal sealed class CommandResult
    {
        public int ExitCode { get; set; }
        public string Output { get; set; }
    }
}
