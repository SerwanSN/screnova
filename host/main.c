/*
 * Screnova 1.0 - native Win32 host + WebView2 UI bridge.
 * Frameless window, no console, scrcpy engine control.
 */
#define _WIN32_WINNT 0x0A00
#define WINVER 0x0A00
#define WIN32_LEAN_AND_MEAN

#include <windows.h>
#include <shlobj.h>
#include <shobjidl.h>
#include <shlwapi.h>
#include <shellapi.h>
#include <objbase.h>
#include <dwmapi.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

#include "WebView2.h"

#ifndef DWMWA_USE_IMMERSIVE_DARK_MODE
#define DWMWA_USE_IMMERSIVE_DARK_MODE 20
#endif
#ifndef DWMWA_WINDOW_CORNER_PREFERENCE
#define DWMWA_WINDOW_CORNER_PREFERENCE 33
#endif
#define DWMWCP_ROUND 2

#define APP_VERSION L"1.0"
#define APP_UPSTREAM L"5.1"

#define WM_APP_LOG      (WM_APP + 1)
#define WM_APP_EXITED   (WM_APP + 2)
#define WM_APP_ADB      (WM_APP + 3)

#define TIMER_STOP 12
#define RING_BASE 5

/* ------------------------------------------------------------------ */
/* Globals                                                             */
/* ------------------------------------------------------------------ */

typedef struct Host {
    HINSTANCE hInst;
    HWND hwnd;
    int dpi;
    BOOL win11;
    wchar_t exe_dir[MAX_PATH];
    wchar_t ui_dir[MAX_PATH];
    wchar_t local_dir[MAX_PATH * 2];
    wchar_t ini_path[MAX_PATH * 2];

    HMODULE wv_loader;
    ICoreWebView2Controller *controller;
    ICoreWebView2 *webview;
    BOOL webview_ready;

    /* theme */
    BOOL dark;
    HBRUSH bg_brush;
    COLORREF bg_color;

    /* session */
    BOOL running;
    BOOL stopping;
    BOOL record_session;
    HANDLE hProcess;
    HANDLE hThread;
    HANDLE log_done;
    DWORD pid;

    BOOL maximized;
} Host;

static Host g;

/* ------------------------------------------------------------------ */
/* StrBuf + conversions                                                */
/* ------------------------------------------------------------------ */

typedef struct StrBuf {
    char *data;
    size_t len;
    size_t cap;
} StrBuf;

static void sb_init(StrBuf *sb) {
    sb->cap = 256;
    sb->len = 0;
    sb->data = malloc(sb->cap);
    if (sb->data) sb->data[0] = 0;
}

static void sb_free(StrBuf *sb) {
    free(sb->data);
    sb->data = NULL;
    sb->len = sb->cap = 0;
}

static void sb_reserve(StrBuf *sb, size_t extra) {
    if (sb->len + extra + 1 <= sb->cap) return;
    size_t ncap = sb->cap ? sb->cap : 256;
    while (ncap < sb->len + extra + 1) ncap *= 2;
    char *nd = realloc(sb->data, ncap);
    if (!nd) return;
    sb->data = nd;
    sb->cap = ncap;
}

static void sb_append(StrBuf *sb, const char *s) {
    if (!s) return;
    size_t n = strlen(s);
    sb_reserve(sb, n);
    if (sb->len + n + 1 > sb->cap) return;
    memcpy(sb->data + sb->len, s, n);
    sb->len += n;
    sb->data[sb->len] = 0;
}

static void sb_appendc(StrBuf *sb, char c) {
    sb_reserve(sb, 1);
    if (sb->len + 2 > sb->cap) return;
    sb->data[sb->len++] = c;
    sb->data[sb->len] = 0;
}

static void sb_append_uint(StrBuf *sb, unsigned v) {
    char tmp[32];
    snprintf(tmp, sizeof(tmp), "%u", v);
    sb_append(sb, tmp);
}

/* JSON-escape an UTF-8 string and wrap it in quotes (drops invalid control bytes as \u00XX) */
static void sb_append_json_str(StrBuf *sb, const char *s) {
    sb_appendc(sb, '"');
    if (s) {
        for (const unsigned char *p = (const unsigned char *)s; *p; ++p) {
            unsigned char c = *p;
            if (c == '"') sb_append(sb, "\\\"");
            else if (c == '\\') sb_append(sb, "\\\\");
            else if (c == '\n') sb_append(sb, "\\n");
            else if (c == '\r') sb_append(sb, "\\r");
            else if (c == '\t') sb_append(sb, "\\t");
            else if (c < 0x20) {
                char tmp[8];
                snprintf(tmp, sizeof(tmp), "\\u%04x", c);
                sb_append(sb, tmp);
            } else if (c == '<') sb_append(sb, "\\u003c");
            else sb_appendc(sb, (char)c);
        }
    }
    sb_appendc(sb, '"');
}

static char *wide_to_utf8_alloc(const wchar_t *w) {
    if (!w) return NULL;
    int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, NULL, 0, NULL, NULL);
    if (n <= 0) return NULL;
    char *out = malloc((size_t)n);
    if (!out) return NULL;
    WideCharToMultiByte(CP_UTF8, 0, w, -1, out, n, NULL, NULL);
    return out;
}

static wchar_t *utf8_to_wide_alloc(const char *s) {
    if (!s) return NULL;
    int n = MultiByteToWideChar(CP_UTF8, 0, s, -1, NULL, 0);
    if (n <= 0) return NULL;
    wchar_t *out = malloc((size_t)n * sizeof(wchar_t));
    if (!out) return NULL;
    MultiByteToWideChar(CP_UTF8, 0, s, -1, out, n);
    return out;
}

static void wcopy(wchar_t *dst, size_t cch, const wchar_t *src) {
    if (!cch) return;
    if (!src) src = L"";
    wcsncpy(dst, src, cch - 1);
    dst[cch - 1] = 0;
}

static void wcat(wchar_t *dst, size_t cch, const wchar_t *src) {
    size_t n = wcslen(dst);
    if (n + 1 >= cch) return;
    wcsncpy(dst + n, src, cch - n - 1);
    dst[cch - 1] = 0;
}

static void wcat_int(wchar_t *dst, size_t cch, int v) {
    wchar_t tmp[24];
    swprintf(tmp, 24, L"%d", v);
    wcat(dst, cch, tmp);
}

static void wquote(wchar_t *dst, size_t cch, const wchar_t *src) {
    wcat(dst, cch, L"\"");
    wcat(dst, cch, src);
    wcat(dst, cch, L"\"");
}

static void trim_w(wchar_t *s) {
    wchar_t *p = s;
    while (*p == L' ' || *p == L'\t' || *p == L'\r' || *p == L'\n') ++p;
    if (p != s) memmove(s, p, (wcslen(p) + 1) * sizeof(wchar_t));
    size_t n = wcslen(s);
    while (n > 0 && (s[n - 1] == L' ' || s[n - 1] == L'\t' || s[n - 1] == L'\r' || s[n - 1] == L'\n')) s[--n] = 0;
}

static void path_join(wchar_t *out, size_t cch, const wchar_t *dir, const wchar_t *name) {
    wcopy(out, cch, dir);
    size_t n = wcslen(out);
    if (n > 0 && out[n - 1] != L'\\' && out[n - 1] != L'/') wcat(out, cch, L"\\");
    wcat(out, cch, name);
}

static BOOL file_exists(const wchar_t *path) {
    DWORD a = GetFileAttributesW(path);
    return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL dir_exists(const wchar_t *path) {
    DWORD a = GetFileAttributesW(path);
    return a != INVALID_FILE_ATTRIBUTES && (a & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL ensure_dir(const wchar_t *path) {
    if (dir_exists(path)) return TRUE;
    int r = SHCreateDirectoryExW(NULL, path, NULL);
    return (r == ERROR_SUCCESS || r == ERROR_ALREADY_EXISTS || r == ERROR_FILE_EXISTS) && dir_exists(path);
}

/* ------------------------------------------------------------------ */
/* Post JSON events to JS                                              */
/* ------------------------------------------------------------------ */

static void post_json(const char *json) {
    if (!g.webview || !g.webview_ready) return;
    wchar_t *w = utf8_to_wide_alloc(json);
    if (!w) return;
    g.webview->lpVtbl->PostWebMessageAsJson(g.webview, w);
    free(w);
}

static void post_log(const char *text) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"log\",\"text\":");
    sb_append_json_str(&sb, text);
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_start_result(BOOL ok, const char *error, DWORD os_error, const char *record_path) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"start_result\",\"ok\":");
    sb_append(&sb, ok ? "true" : "false");
    sb_append(&sb, ",\"error\":");
    if (error) sb_append_json_str(&sb, error);
    else sb_append(&sb, "null");
    sb_append(&sb, ",\"osError\":");
    sb_append_uint(&sb, os_error);
    sb_append(&sb, ",\"recordPath\":");
    if (record_path) sb_append_json_str(&sb, record_path);
    else sb_append(&sb, "null");
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_session(const char *state, DWORD code, BOOL stopping, BOOL recorded) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"session\",\"state\":");
    sb_append_json_str(&sb, state);
    if (!strcmp(state, "exited")) {
        sb_append(&sb, ",\"code\":");
        sb_append_uint(&sb, code);
        sb_append(&sb, ",\"stopping\":");
        sb_append(&sb, stopping ? "true" : "false");
        sb_append(&sb, ",\"recorded\":");
        sb_append(&sb, recorded ? "true" : "false");
    }
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_adb(const char *task, BOOL launched, DWORD exit_code, const char *output) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"adb\",\"task\":");
    sb_append_json_str(&sb, task ? task : "");
    sb_append(&sb, ",\"launched\":");
    sb_append(&sb, launched ? "true" : "false");
    sb_append(&sb, ",\"exitCode\":");
    sb_append_uint(&sb, exit_code);
    sb_append(&sb, ",\"output\":");
    sb_append_json_str(&sb, output ? output : "");
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_folder(const char *path) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"folder\",\"path\":");
    sb_append_json_str(&sb, path ? path : "");
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_window_state(void) {
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"window\",\"maximized\":");
    sb_append(&sb, g.maximized ? "true" : "false");
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
}

static void post_init(void) {
    wchar_t recdef[MAX_PATH + 32];
    path_join(recdef, MAX_PATH + 32, g.exe_dir, L"recordings");
    char *recdef_u = wide_to_utf8_alloc(recdef);
    char *dir_u = wide_to_utf8_alloc(g.exe_dir);
    StrBuf sb;
    sb_init(&sb);
    sb_append(&sb, "{\"type\":\"init\",\"version\":\"1.0\",\"upstream\":\"5.1\",\"exeDir\":");
    sb_append_json_str(&sb, dir_u ? dir_u : "");
    sb_append(&sb, ",\"recordDefault\":");
    sb_append_json_str(&sb, recdef_u ? recdef_u : "");
    sb_append(&sb, ",\"dark\":");
    sb_append(&sb, g.dark ? "true" : "false");
    sb_append(&sb, ",\"maximized\":");
    sb_append(&sb, g.maximized ? "true" : "false");
    sb_append(&sb, ",\"win11\":");
    sb_append(&sb, g.win11 ? "true" : "false");
    sb_appendc(&sb, '}');
    post_json(sb.data);
    sb_free(&sb);
    free(recdef_u);
    free(dir_u);
}

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

static void apply_theme(BOOL dark) {
    g.dark = dark;
    if (g.bg_brush) DeleteObject(g.bg_brush);
    g.bg_color = dark ? RGB(8, 12, 23) : RGB(237, 241, 247);
    g.bg_brush = CreateSolidBrush(g.bg_color);

    BOOL dk = dark;
    if (g.hwnd) {
        DwmSetWindowAttribute(g.hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, &dk, sizeof(dk));
        InvalidateRect(g.hwnd, NULL, TRUE);
    }
    if (g.controller) {
        ICoreWebView2Controller2 *c2 = NULL;
        if (SUCCEEDED(g.controller->lpVtbl->QueryInterface(g.controller, &IID_ICoreWebView2Controller2, (void **)&c2)) && c2) {
            COREWEBVIEW2_COLOR col;
            col.A = 255;
            col.R = GetRValue(g.bg_color);
            col.G = GetGValue(g.bg_color);
            col.B = GetBValue(g.bg_color);
            c2->lpVtbl->put_DefaultBackgroundColor(c2, col);
            c2->lpVtbl->Release(c2);
        }
    }
}

/* ------------------------------------------------------------------ */
/* Window helpers                                                      */
/* ------------------------------------------------------------------ */

static int ring_size(void) {
    return MulDiv(RING_BASE, g.dpi > 0 ? g.dpi : 96, 96);
}

static void resize_webview(void) {
    if (!g.controller || !g.hwnd) return;
    RECT rc;
    GetClientRect(g.hwnd, &rc);
    if (!IsZoomed(g.hwnd)) {
        int b = ring_size();
        rc.left += b;
        rc.top += b;
        rc.right -= b;
        rc.bottom -= b;
        if (rc.right < rc.left) rc.right = rc.left;
        if (rc.bottom < rc.top) rc.bottom = rc.top;
    }
    g.controller->lpVtbl->put_Bounds(g.controller, rc);
}

static void set_webview_scale(void) {
    if (!g.controller || !g.hwnd) return;
    UINT wdpi = GetDpiForWindow(g.hwnd);
    if (wdpi == 0) wdpi = 96;
    g.dpi = (int)wdpi;
    ICoreWebView2Controller3 *c3 = NULL;
    if (SUCCEEDED(g.controller->lpVtbl->QueryInterface(g.controller, &IID_ICoreWebView2Controller3, (void **)&c3)) && c3) {
        c3->lpVtbl->put_ShouldDetectMonitorScaleChanges(c3, TRUE);
        c3->lpVtbl->put_RasterizationScale(c3, (double)wdpi / 96.0);
        c3->lpVtbl->Release(c3);
    }
}

static void save_window_placement(void) {
    if (!g.hwnd || !g.ini_path[0]) return;
    WINDOWPLACEMENT wp;
    wp.length = sizeof(wp);
    if (!GetWindowPlacement(g.hwnd, &wp)) return;
    int maximized = (wp.showCmd == SW_SHOWMAXIMIZED || IsZoomed(g.hwnd)) ? 1 : 0;
    RECT wr = wp.rcNormalPosition;
    wchar_t buf[32];
    swprintf(buf, 32, L"%d", (int)(wr.right - wr.left));
    WritePrivateProfileStringW(L"window2", L"w", buf, g.ini_path);
    swprintf(buf, 32, L"%d", (int)(wr.bottom - wr.top));
    WritePrivateProfileStringW(L"window2", L"h", buf, g.ini_path);
    swprintf(buf, 32, L"%d", maximized);
    WritePrivateProfileStringW(L"window2", L"max", buf, g.ini_path);
}

/* ------------------------------------------------------------------ */
/* Clipboard / shell helpers                                           */
/* ------------------------------------------------------------------ */

static void copy_to_clipboard(const char *utf8) {
    if (!utf8) return;
    wchar_t *w = utf8_to_wide_alloc(utf8);
    if (!w) return;
    size_t bytes = (wcslen(w) + 1) * sizeof(wchar_t);
    BOOL opened = FALSE;
    for (int i = 0; i < 8 && !opened; ++i) {
        opened = OpenClipboard(g.hwnd);
        if (!opened) Sleep(15);
    }
    if (opened) {
        EmptyClipboard();
        HGLOBAL mem = GlobalAlloc(GMEM_MOVEABLE, bytes);
        if (mem) {
            void *p = GlobalLock(mem);
            if (p) {
                memcpy(p, w, bytes);
                GlobalUnlock(mem);
                if (!SetClipboardData(CF_UNICODETEXT, mem)) GlobalFree(mem);
            } else {
                GlobalFree(mem);
            }
        }
        CloseClipboard();
    }
    free(w);
}

static void open_folder(const wchar_t *path) {
    if (!path || !path[0]) return;
    ShellExecuteW(g.hwnd, L"open", path, NULL, NULL, SW_SHOWNORMAL);
}

/* Also select the recorded file inside Explorer if given a file path */
static void open_folder_or_file(const wchar_t *path) {
    if (!path || !path[0]) return;
    DWORD a = GetFileAttributesW(path);
    if (a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY)) {
        wchar_t args[MAX_PATH * 2 + 16];
        swprintf(args, MAX_PATH * 2 + 16, L"/select,\"%ls\"", path);
        ShellExecuteW(g.hwnd, L"open", L"explorer.exe", args, NULL, SW_SHOWNORMAL);
    } else {
        open_folder(path);
    }
}

/* ------------------------------------------------------------------ */
/* run_capture + async adb tasks                                       */
/* ------------------------------------------------------------------ */

static BOOL run_capture(const wchar_t *cmdline, const wchar_t *cwd, DWORD timeout_ms,
                        char **out_utf8, DWORD *exit_code) {
    if (out_utf8) *out_utf8 = NULL;
    if (exit_code) *exit_code = (DWORD)-1;

    SECURITY_ATTRIBUTES sa = { sizeof(sa), NULL, TRUE };
    HANDLE rd = NULL, wr = NULL;
    if (!CreatePipe(&rd, &wr, &sa, 0)) return FALSE;
    SetHandleInformation(rd, HANDLE_FLAG_INHERIT, 0);
    HANDLE nul = CreateFileW(L"NUL", GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
                             &sa, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);

    STARTUPINFOW si;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESTDHANDLES | STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    si.hStdInput = nul;
    si.hStdOutput = wr;
    si.hStdError = wr;

    PROCESS_INFORMATION pi;
    ZeroMemory(&pi, sizeof(pi));
    wchar_t *cmd = _wcsdup(cmdline);
    BOOL ok = cmd && CreateProcessW(NULL, cmd, NULL, NULL, TRUE, CREATE_NO_WINDOW,
                                    NULL, cwd, &si, &pi);
    free(cmd);
    CloseHandle(wr);
    if (nul != INVALID_HANDLE_VALUE) CloseHandle(nul);
    if (!ok) { CloseHandle(rd); return FALSE; }

    size_t cap = 4096, len = 0;
    char *buf = malloc(cap);
    if (!buf) {
        CloseHandle(rd); CloseHandle(pi.hProcess); CloseHandle(pi.hThread);
        return FALSE;
    }
    buf[0] = 0;

    ULONGLONG start = GetTickCount64();
    ULONGLONG exit_tick = 0;
    BOOL proc_exited = FALSE, timed_out = FALSE;

    for (;;) {
        DWORD avail = 0;
        BOOL peek = PeekNamedPipe(rd, NULL, 0, NULL, &avail, NULL);
        if (!peek) {
            if (GetLastError() == ERROR_BROKEN_PIPE) break;
        } else if (avail > 0) {
            char tmp[4096];
            DWORD want = avail > (DWORD)sizeof(tmp) ? (DWORD)sizeof(tmp) : avail;
            DWORD got = 0;
            if (ReadFile(rd, tmp, want, &got, NULL) && got > 0) {
                if (len + got + 1 > cap) {
                    while (cap < len + got + 1) cap *= 2;
                    char *nb = realloc(buf, cap);
                    if (!nb) break;
                    buf = nb;
                }
                memcpy(buf + len, tmp, got);
                len += got;
                buf[len] = 0;
            } else if (GetLastError() == ERROR_BROKEN_PIPE) {
                break;
            }
            continue;
        }

        if (!proc_exited) {
            if (WaitForSingleObject(pi.hProcess, 0) == WAIT_OBJECT_0) {
                proc_exited = TRUE;
                exit_tick = GetTickCount64();
            } else if (GetTickCount64() - start > timeout_ms) {
                TerminateProcess(pi.hProcess, 1);
                WaitForSingleObject(pi.hProcess, 500);
                timed_out = TRUE;
                proc_exited = TRUE;
                exit_tick = GetTickCount64();
            }
        } else if (GetTickCount64() - exit_tick > 250) {
            break;
        }
        Sleep(proc_exited ? 5 : 10);
    }

    for (;;) {
        DWORD avail = 0;
        if (!PeekNamedPipe(rd, NULL, 0, NULL, &avail, NULL) || avail == 0) break;
        char tmp[4096];
        DWORD want = avail > (DWORD)sizeof(tmp) ? (DWORD)sizeof(tmp) : avail;
        DWORD got = 0;
        if (!ReadFile(rd, tmp, want, &got, NULL) || got == 0) break;
        if (len + got + 1 > cap) {
            while (cap < len + got + 1) cap *= 2;
            char *nb = realloc(buf, cap);
            if (!nb) break;
            buf = nb;
        }
        memcpy(buf + len, tmp, got);
        len += got;
        buf[len] = 0;
    }

    DWORD code = 0;
    GetExitCodeProcess(pi.hProcess, &code);
    if (exit_code) *exit_code = timed_out ? 124 : code;
    if (out_utf8) *out_utf8 = buf; else free(buf);

    CloseHandle(rd);
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return TRUE;
}

typedef struct AdbTask {
    char *task;
    wchar_t *args;
} AdbTask;

typedef struct AdbResult {
    char *task;
    BOOL launched;
    DWORD exit_code;
    char *output;
} AdbResult;

static DWORD WINAPI adb_thread(LPVOID param) {
    AdbTask *t = param;
    wchar_t exe[MAX_PATH + 32];
    path_join(exe, MAX_PATH + 32, g.exe_dir, L"adb.exe");
    wchar_t cmd[4096];
    cmd[0] = 0;
    wquote(cmd, 4096, exe);
    wcat(cmd, 4096, L" ");
    wcat(cmd, 4096, t->args);

    AdbResult *r = calloc(1, sizeof(*r));
    if (r) {
        r->task = t->task;
        r->launched = run_capture(cmd, g.exe_dir, 20000, &r->output, &r->exit_code);
        if (!PostMessageW(g.hwnd, WM_APP_ADB, 0, (LPARAM)r)) {
            free(r->output);
            free(r->task);
            free(r);
        }
    } else {
        free(t->task);
    }
    free(t->args);
    free(t);
    return 0;
}

static void start_adb_task(const char *task, const char *args_utf8) {
    AdbTask *t = calloc(1, sizeof(*t));
    if (!t) return;
    t->task = _strdup(task ? task : "");
    t->args = utf8_to_wide_alloc(args_utf8 ? args_utf8 : "");
    HANDLE th = CreateThread(NULL, 0, adb_thread, t, 0, NULL);
    if (th) CloseHandle(th);
    else { free(t->task); free(t->args); free(t); }
}

/* ------------------------------------------------------------------ */
/* scrcpy session                                                      */
/* ------------------------------------------------------------------ */

typedef struct ReaderParam {
    HWND hwnd;
    HANDLE rd;
    HANDLE done;
} ReaderParam;

static DWORD WINAPI log_reader_thread(LPVOID param) {
    ReaderParam *rp = param;
    HWND hwnd = rp->hwnd;
    HANDLE rd = rp->rd;
    HANDLE done = rp->done;
    free(rp);

    unsigned char pending[8];
    int plen = 0;
    char buf[4096];

    for (;;) {
        DWORD got = 0;
        if (!ReadFile(rd, buf, sizeof(buf), &got, NULL) || got == 0) break;

        unsigned char comb[4104];
        memcpy(comb, pending, (size_t)plen);
        memcpy(comb + plen, buf, got);
        int total = plen + (int)got;

        int cut = total;
        if (total > 0) {
            int start = total - 1;
            int back = 0;
            while (start > 0 && (comb[start] & 0xC0) == 0x80 && back < 3) { --start; ++back; }
            unsigned char lead = comb[start];
            int seqlen = 1;
            if (lead >= 0xC2 && lead <= 0xDF) seqlen = 2;
            else if (lead >= 0xE0 && lead <= 0xEF) seqlen = 3;
            else if (lead >= 0xF0 && lead <= 0xF4) seqlen = 4;
            if (seqlen > 1 && total - start < seqlen) cut = start;
        }

        if (cut > 0) {
            char *chunk = malloc((size_t)cut + 1);
            if (chunk) {
                memcpy(chunk, comb, (size_t)cut);
                chunk[cut] = 0;
                if (!PostMessageW(hwnd, WM_APP_LOG, 0, (LPARAM)chunk)) free(chunk);
            }
        }
        plen = total - cut;
        if (plen > 0) memmove(pending, comb + cut, (size_t)plen);
    }

    if (plen > 0) {
        char *chunk = malloc((size_t)plen + 1);
        if (chunk) {
            memcpy(chunk, pending, (size_t)plen);
            chunk[plen] = 0;
            if (!PostMessageW(hwnd, WM_APP_LOG, 0, (LPARAM)chunk)) free(chunk);
        }
    }
    if (done) SetEvent(done);
    CloseHandle(rd);
    return 0;
}

static DWORD WINAPI monitor_thread(LPVOID param) {
    (void)param;
    WaitForSingleObject(g.hProcess, INFINITE);
    DWORD code = 0;
    GetExitCodeProcess(g.hProcess, &code);
    if (g.log_done) WaitForSingleObject(g.log_done, 400);
    PostMessageW(g.hwnd, WM_APP_EXITED, (WPARAM)code, 0);
    return 0;
}

static BOOL CALLBACK enum_close_mirror(HWND h, LPARAM lp) {
    DWORD pid = 0;
    GetWindowThreadProcessId(h, &pid);
    if (pid == (DWORD)lp && IsWindowVisible(h)) PostMessageW(h, WM_CLOSE, 0, 0);
    return TRUE;
}

static void close_mirror_windows(DWORD pid) {
    if (pid) EnumWindows(enum_close_mirror, (LPARAM)pid);
}

typedef struct StartOptions {
    char serial[160];
    int max_size;
    int bitrate;
    int fps;
    char codec[16];
    BOOL audio, stay_awake, screen_off, show_touches, ontop, borderless;
    BOOL readonly, keep_active, power_off_close, fullscreen, record;
    char record_dir[1024];
} StartOptions;

static BOOL wcat_file_unique(wchar_t *path, size_t cch, const wchar_t *dir, wchar_t *fname) {
    size_t dot = wcslen(fname);
    wchar_t base[96];
    wcopy(base, 96, fname);
    if (dot > 4 && !wcscmp(fname + dot - 4, L".mkv")) dot -= 4;
    for (int i = 0; i < 100; ++i) {
        if (i == 0) wcopy(fname, 96, base);
        else {
            wcopy(fname, 96, base);
            fname[dot] = 0;
            wcat(fname, 96, L"-");
            wcat_int(fname, 96, i + 1);
            wcat(fname, 96, L".mkv");
        }
        wcopy(path, cch, dir);
        size_t n = wcslen(path);
        if (n > 0 && path[n - 1] != L'\\' && path[n - 1] != L'/') wcat(path, cch, L"\\");
        wcat(path, cch, fname);
        if (!file_exists(path) && !dir_exists(path)) return TRUE;
    }
    return FALSE;
}

static void start_session(const StartOptions *o) {
    if (g.running) { post_start_result(FALSE, "busy", 0, NULL); return; }

    wchar_t exe[MAX_PATH + 32], adb[MAX_PATH + 32], server[MAX_PATH + 32];
    path_join(exe, MAX_PATH + 32, g.exe_dir, L"scrcpy.exe");
    path_join(adb, MAX_PATH + 32, g.exe_dir, L"adb.exe");
    path_join(server, MAX_PATH + 32, g.exe_dir, L"scrcpy-server");
    if (!file_exists(exe) || !file_exists(adb) || !file_exists(server)) {
        post_start_result(FALSE, "missing_files", 0, NULL);
        return;
    }

    wchar_t recpath[MAX_PATH + 64];
    recpath[0] = 0;
    if (o->record) {
        wchar_t *dir = utf8_to_wide_alloc(o->record_dir);
        if (dir) trim_w(dir);
        if (!dir || !dir[0]) { free(dir); post_start_result(FALSE, "record_dir", 0, NULL); return; }
        if (!ensure_dir(dir)) { free(dir); post_start_result(FALSE, "record_dir", 0, NULL); return; }
        SYSTEMTIME st;
        GetLocalTime(&st);
        wchar_t fname[96];
        swprintf(fname, 96, L"rec-%04d%02d%02d-%02d%02d%02d.mkv",
                 st.wYear, st.wMonth, st.wDay, st.wHour, st.wMinute, st.wSecond);
        if (!wcat_file_unique(recpath, MAX_PATH + 64, dir, fname)) {
            free(dir);
            post_start_result(FALSE, "record_dir", 0, NULL);
            return;
        }
        free(dir);
    }

    wchar_t cmd[4608];
    cmd[0] = 0;
    wquote(cmd, 4608, exe);
    wcat(cmd, 4608, L" -s ");
    wchar_t *wserial = utf8_to_wide_alloc(o->serial);
    if (!wserial) { post_start_result(FALSE, "spawn_failed", 0, NULL); return; }
    wquote(cmd, 4608, wserial);
    free(wserial);

    if (o->max_size > 0) {
        wcat(cmd, 4608, L" --max-size=");
        wcat_int(cmd, 4608, o->max_size);
    }
    if (o->bitrate > 0) {
        wcat(cmd, 4608, L" --video-bit-rate=");
        wcat_int(cmd, 4608, o->bitrate);
        wcat(cmd, 4608, L"M");
    }
    if (o->fps > 0) {
        wcat(cmd, 4608, L" --max-fps=");
        wcat_int(cmd, 4608, o->fps);
    }
    if (o->codec[0]) {
        wchar_t *wc = utf8_to_wide_alloc(o->codec);
        if (wc) {
            wcat(cmd, 4608, L" --video-codec=");
            wcat(cmd, 4608, wc);
            free(wc);
        }
    }
    if (!o->audio) wcat(cmd, 4608, L" --no-audio");
    if (o->stay_awake) wcat(cmd, 4608, L" --stay-awake");
    if (o->screen_off) wcat(cmd, 4608, L" --turn-screen-off");
    if (o->show_touches) wcat(cmd, 4608, L" --show-touches");
    if (o->ontop) wcat(cmd, 4608, L" --always-on-top");
    if (o->borderless) wcat(cmd, 4608, L" --window-borderless");
    if (o->readonly) wcat(cmd, 4608, L" --no-control");
    if (o->keep_active) wcat(cmd, 4608, L" --keep-active");
    if (o->power_off_close) wcat(cmd, 4608, L" --power-off-on-close");
    if (o->fullscreen) wcat(cmd, 4608, L" --fullscreen");
    if (recpath[0]) {
        wcat(cmd, 4608, L" --record=");
        wquote(cmd, 4608, recpath);
    }

    SECURITY_ATTRIBUTES sa = { sizeof(sa), NULL, TRUE };
    HANDLE rd = NULL, wr = NULL;
    if (!CreatePipe(&rd, &wr, &sa, 0)) { post_start_result(FALSE, "spawn_failed", GetLastError(), NULL); return; }
    SetHandleInformation(rd, HANDLE_FLAG_INHERIT, 0);
    HANDLE nul = CreateFileW(L"NUL", GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
                             &sa, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);

    STARTUPINFOW si;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESTDHANDLES | STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    si.hStdInput = nul;
    si.hStdOutput = wr;
    si.hStdError = wr;

    PROCESS_INFORMATION pi;
    ZeroMemory(&pi, sizeof(pi));
    wchar_t *cmdcopy = _wcsdup(cmd);
    BOOL ok = cmdcopy && CreateProcessW(NULL, cmdcopy, NULL, NULL, TRUE, CREATE_NO_WINDOW,
                                        NULL, g.exe_dir, &si, &pi);
    DWORD os_err = ok ? 0 : GetLastError();
    free(cmdcopy);
    CloseHandle(wr);
    if (nul != INVALID_HANDLE_VALUE) CloseHandle(nul);
    if (!ok) {
        CloseHandle(rd);
        post_start_result(FALSE, "spawn_failed", os_err, NULL);
        return;
    }

    g.hProcess = pi.hProcess;
    g.hThread = pi.hThread;
    g.pid = pi.dwProcessId;
    g.running = TRUE;
    g.stopping = FALSE;
    g.record_session = o->record;
    if (g.log_done) ResetEvent(g.log_done);

    /* Echo the exact command to the log before scrcpy output arrives */
    {
        char *cmd_u = wide_to_utf8_alloc(cmd);
        StrBuf sb;
        sb_init(&sb);
        sb_append(&sb, "> ");
        sb_append(&sb, cmd_u ? cmd_u : "");
        sb_append(&sb, "\n");
        post_log(sb.data);
        sb_free(&sb);
        free(cmd_u);
    }

    char *rec_u = recpath[0] ? wide_to_utf8_alloc(recpath) : NULL;
    post_start_result(TRUE, NULL, 0, rec_u);

    ReaderParam *rp = malloc(sizeof(*rp));
    if (rp) {
        rp->hwnd = g.hwnd;
        rp->rd = rd;
        rp->done = g.log_done;
        HANDLE rt = CreateThread(NULL, 0, log_reader_thread, rp, 0, NULL);
        if (rt) CloseHandle(rt);
        else { CloseHandle(rd); free(rp); }
    } else {
        CloseHandle(rd);
    }
    HANDLE mt = CreateThread(NULL, 0, monitor_thread, NULL, 0, NULL);
    if (mt) CloseHandle(mt);
    free(rec_u);
}

static void stop_session(void) {
    if (!g.running || g.stopping) return;
    g.stopping = TRUE;
    post_session("stopping", 0, FALSE, FALSE);
    close_mirror_windows(g.pid);
    SetTimer(g.hwnd, TIMER_STOP, 4000, NULL);
}

static void on_process_exited(DWORD code) {
    if (!g.running) return;
    KillTimer(g.hwnd, TIMER_STOP);
    BOOL was_stopping = g.stopping;
    BOOL recorded = g.record_session;
    g.running = FALSE;
    g.stopping = FALSE;
    if (g.hThread) { CloseHandle(g.hThread); g.hThread = NULL; }
    if (g.hProcess) { CloseHandle(g.hProcess); g.hProcess = NULL; }
    g.pid = 0;
    post_session("exited", code, was_stopping, recorded);
}

/* ------------------------------------------------------------------ */
/* JS command handling                                                 */
/* ------------------------------------------------------------------ */

typedef struct Kv {
    char *key;
    char *val;
} Kv;

static char *kv_get(Kv *kv, int n, const char *key) {
    for (int i = 0; i < n; ++i) {
        if (!strcmp(kv[i].key, key)) return kv[i].val;
    }
    return NULL;
}

static int kv_int(Kv *kv, int n, const char *key, int def) {
    char *v = kv_get(kv, n, key);
    if (!v || !v[0]) return def;
    return atoi(v);
}

static BOOL kv_bool(Kv *kv, int n, const char *key) {
    char *v = kv_get(kv, n, key);
    return v && !strcmp(v, "1");
}

static void handle_action_start(Kv *kv, int n) {
    StartOptions o;
    ZeroMemory(&o, sizeof(o));
    char *v;
    v = kv_get(kv, n, "serial"); if (v) snprintf(o.serial, sizeof(o.serial), "%s", v);
    o.max_size = kv_int(kv, n, "max_size", 0);
    o.bitrate = kv_int(kv, n, "bitrate", 8);
    o.fps = kv_int(kv, n, "fps", 0);
    v = kv_get(kv, n, "codec"); if (v) snprintf(o.codec, sizeof(o.codec), "%s", v);
    o.audio = !kv_get(kv, n, "audio") || kv_bool(kv, n, "audio");
    o.stay_awake = kv_bool(kv, n, "stay_awake");
    o.screen_off = kv_bool(kv, n, "screen_off");
    o.show_touches = kv_bool(kv, n, "show_touches");
    o.ontop = kv_bool(kv, n, "ontop");
    o.borderless = kv_bool(kv, n, "borderless");
    o.readonly = kv_bool(kv, n, "readonly");
    o.keep_active = kv_bool(kv, n, "keep_active");
    o.power_off_close = kv_bool(kv, n, "power_off_close");
    o.fullscreen = kv_bool(kv, n, "fullscreen");
    o.record = kv_bool(kv, n, "record");
    v = kv_get(kv, n, "record_dir"); if (v) snprintf(o.record_dir, sizeof(o.record_dir), "%s", v);
    start_session(&o);
}

static void pick_folder(void) {
    IFileOpenDialog *dlg = NULL;
    HRESULT hr = CoCreateInstance(&CLSID_FileOpenDialog, NULL, CLSCTX_INPROC_SERVER,
                                  &IID_IFileOpenDialog, (void **)&dlg);
    if (FAILED(hr) || !dlg) {
        /* Fallback to the classic picker */
        BROWSEINFOW bi;
        ZeroMemory(&bi, sizeof(bi));
        bi.hwndOwner = g.hwnd;
        bi.ulFlags = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE | BIF_USENEWUI;
        PIDLIST_ABSOLUTE pidl = SHBrowseForFolderW(&bi);
        if (pidl) {
            wchar_t path[MAX_PATH * 2];
            if (SHGetPathFromIDListW(pidl, path)) {
                char *u = wide_to_utf8_alloc(path);
                post_folder(u);
                free(u);
            } else {
                post_folder("");
            }
            CoTaskMemFree(pidl);
        } else {
            post_folder("");
        }
        return;
    }

    DWORD opts = 0;
    dlg->lpVtbl->GetOptions(dlg, &opts);
    dlg->lpVtbl->SetOptions(dlg, opts | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST);
    char *result = NULL;
    if (SUCCEEDED(dlg->lpVtbl->Show(dlg, g.hwnd))) {
        IShellItem *item = NULL;
        if (SUCCEEDED(dlg->lpVtbl->GetResult(dlg, &item)) && item) {
            PWSTR wpath = NULL;
            if (SUCCEEDED(item->lpVtbl->GetDisplayName(item, SIGDN_FILESYSPATH, &wpath)) && wpath) {
                result = wide_to_utf8_alloc(wpath);
                CoTaskMemFree(wpath);
            }
            item->lpVtbl->Release(item);
        }
    }
    dlg->lpVtbl->Release(dlg);
    post_folder(result ? result : "");
    free(result);
}

static void handle_js_message(const char *msg) {
    if (!msg) return;

    /* ACTION:copy with multiline TEXT payload */
    if (!strncmp(msg, "ACTION:copy\n", 12)) {
        const char *text = strstr(msg, "\nTEXT:");
        if (text) copy_to_clipboard(text + 6);
        return;
    }

    /* Split into key:value lines */
    char *copy = _strdup(msg);
    if (!copy) return;
    Kv kv[64];
    int n = 0;
    char *line = copy;
    while (line && *line && n < 64) {
        char *nl = strchr(line, '\n');
        if (nl) *nl = 0;
        size_t len = strlen(line);
        if (len > 0 && line[len - 1] == '\r') line[len - 1] = 0;
        char *colon = strchr(line, ':');
        if (colon) {
            *colon = 0;
            kv[n].key = line;
            kv[n].val = colon + 1;
            ++n;
        }
        line = nl ? nl + 1 : NULL;
    }

    char *action = kv_get(kv, n, "ACTION");
    if (action) {
        if (!strcmp(action, "hello")) {
            g.webview_ready = TRUE;
            post_init();
            post_window_state();
        } else if (!strcmp(action, "start")) {
            handle_action_start(kv, n);
        } else if (!strcmp(action, "stop")) {
            stop_session();
        } else if (!strcmp(action, "adb")) {
            char *task = kv_get(kv, n, "TASK");
            char *arg = kv_get(kv, n, "ARG");
            start_adb_task(task, arg);
        } else if (!strcmp(action, "browse_folder")) {
            pick_folder();
        } else if (!strcmp(action, "theme")) {
            char *v = kv_get(kv, n, "THEME");
            apply_theme(v && !strcmp(v, "dark"));
        } else if (!strcmp(action, "drag")) {
            ReleaseCapture();
            SendMessageW(g.hwnd, WM_NCLBUTTONDOWN, HTCAPTION, 0);
        } else if (!strcmp(action, "window_minimize")) {
            ShowWindow(g.hwnd, SW_MINIMIZE);
        } else if (!strcmp(action, "window_maximize")) {
            ShowWindow(g.hwnd, IsZoomed(g.hwnd) ? SW_RESTORE : SW_MAXIMIZE);
        } else if (!strcmp(action, "window_close")) {
            PostMessageW(g.hwnd, WM_CLOSE, 0, 0);
        } else if (!strcmp(action, "open_url")) {
            char *v = kv_get(kv, n, "URL");
            if (v && (!strncmp(v, "https://", 8) || !strncmp(v, "http://", 7))) {
                wchar_t *w = utf8_to_wide_alloc(v);
                if (w) { ShellExecuteW(g.hwnd, L"open", w, NULL, NULL, SW_SHOWNORMAL); free(w); }
            }
        } else if (!strcmp(action, "open_folder")) {
            char *v = kv_get(kv, n, "PATH");
            if (v && v[0]) {
                wchar_t *w = utf8_to_wide_alloc(v);
                if (w) { open_folder_or_file(w); free(w); }
            }
        }
    }

    free(copy);
}

/* ------------------------------------------------------------------ */
/* WebView2 handlers                                                   */
/* ------------------------------------------------------------------ */

static HRESULT STDMETHODCALLTYPE handler_qi(void *This, REFIID riid, void **ppv) {
    (void)riid;
    if (!ppv) return E_POINTER;
    *ppv = This;
    return S_OK;
}

/* --- environment completed handler --- */
static HRESULT STDMETHODCALLTYPE env_qi(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This, REFIID riid, void **ppv) {
    return handler_qi(This, riid, ppv);
}
static ULONG STDMETHODCALLTYPE env_addref(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This) { (void)This; return 2; }
static ULONG STDMETHODCALLTYPE env_release(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This) { (void)This; return 1; }

static void fatal_webview(HRESULT hr) {
    wchar_t msg[1024];
    swprintf(msg, 1024,
             L"تعذّر تشغيل واجهة Screnova لأن مكوّن Microsoft Edge WebView2 Runtime غير متوفر أو تالف.\n"
             L"Screnova needs the Microsoft Edge WebView2 Runtime.\n\n"
             L"اضغط «نعم» لفتح صفحة التنزيل الرسمية، ثم أعد تشغيل البرنامج.\n"
             L"(HRESULT 0x%08lX)",
             (unsigned long)hr);
    if (MessageBoxW(g.hwnd, msg, L"Screnova", MB_YESNO | MB_ICONERROR) == IDYES) {
        ShellExecuteW(NULL, L"open", L"https://go.microsoft.com/fwlink/p/?LinkId=2124703", NULL, NULL, SW_SHOWNORMAL);
    }
}

static HRESULT STDMETHODCALLTYPE ctrl_qi(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This, REFIID riid, void **ppv) {
    return handler_qi(This, riid, ppv);
}
static ULONG STDMETHODCALLTYPE ctrl_addref(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This) { (void)This; return 2; }
static ULONG STDMETHODCALLTYPE ctrl_release(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This) { (void)This; return 1; }

static HRESULT STDMETHODCALLTYPE msg_qi(ICoreWebView2WebMessageReceivedEventHandler *This, REFIID riid, void **ppv) {
    return handler_qi(This, riid, ppv);
}
static ULONG STDMETHODCALLTYPE msg_addref(ICoreWebView2WebMessageReceivedEventHandler *This) { (void)This; return 2; }
static ULONG STDMETHODCALLTYPE msg_release(ICoreWebView2WebMessageReceivedEventHandler *This) { (void)This; return 1; }

static HRESULT STDMETHODCALLTYPE msg_invoke(ICoreWebView2WebMessageReceivedEventHandler *This,
                                            ICoreWebView2 *sender,
                                            ICoreWebView2WebMessageReceivedEventArgs *args) {
    (void)This; (void)sender;
    LPWSTR wmsg = NULL;
    if (SUCCEEDED(args->lpVtbl->TryGetWebMessageAsString(args, &wmsg)) && wmsg) {
        char *u = wide_to_utf8_alloc(wmsg);
        CoTaskMemFree(wmsg);
        if (u) {
            handle_js_message(u);
            free(u);
        }
    }
    return S_OK;
}

static ICoreWebView2CreateCoreWebView2ControllerCompletedHandler ctrl_handler;

static HRESULT STDMETHODCALLTYPE env_invoke(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This,
                                            HRESULT errorCode, ICoreWebView2Environment *env) {
    (void)This;
    if (FAILED(errorCode) || !env) {
        fatal_webview(errorCode);
        PostQuitMessage(0);
        return S_OK;
    }
    env->lpVtbl->CreateCoreWebView2Controller(env, g.hwnd, &ctrl_handler);
    return S_OK;
}

static ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandlerVtbl env_vtbl = {
    env_qi, env_addref, env_release, env_invoke
};
static ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler env_handler = { &env_vtbl };

static ICoreWebView2WebMessageReceivedEventHandlerVtbl msg_vtbl = {
    msg_qi, msg_addref, msg_release, msg_invoke
};
static ICoreWebView2WebMessageReceivedEventHandler msg_handler = { &msg_vtbl };

static HRESULT STDMETHODCALLTYPE ctrl_invoke(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This,
                                             HRESULT errorCode, ICoreWebView2Controller *controller);

static ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl ctrl_vtbl = {
    ctrl_qi, ctrl_addref, ctrl_release, ctrl_invoke
};
static ICoreWebView2CreateCoreWebView2ControllerCompletedHandler ctrl_handler = { &ctrl_vtbl };

static HRESULT STDMETHODCALLTYPE ctrl_invoke(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This,
                                             HRESULT errorCode, ICoreWebView2Controller *controller) {
    (void)This;
    if (FAILED(errorCode) || !controller) {
        fatal_webview(errorCode);
        PostQuitMessage(0);
        return S_OK;
    }
    g.controller = controller;
    controller->lpVtbl->AddRef(controller);

    ICoreWebView2 *webview = NULL;
    if (FAILED(controller->lpVtbl->get_CoreWebView2(controller, &webview)) || !webview) {
        fatal_webview(E_FAIL);
        PostQuitMessage(0);
        return S_OK;
    }
    g.webview = webview;

    ICoreWebView2Settings *settings = NULL;
    if (SUCCEEDED(webview->lpVtbl->get_Settings(webview, &settings)) && settings) {
        settings->lpVtbl->put_IsStatusBarEnabled(settings, FALSE);
        settings->lpVtbl->put_AreDefaultContextMenusEnabled(settings, FALSE);
        settings->lpVtbl->put_IsZoomControlEnabled(settings, FALSE);
        wchar_t dev[8];
        BOOL devmode = GetEnvironmentVariableW(L"SN_DEV", dev, 8) > 0;
        settings->lpVtbl->put_AreDevToolsEnabled(settings, devmode ? TRUE : FALSE);
        settings->lpVtbl->Release(settings);
    }

    webview->lpVtbl->add_WebMessageReceived(webview, &msg_handler, NULL);

    /* apply current theme colors */
    apply_theme(g.dark);
    set_webview_scale();
    resize_webview();

    ICoreWebView2_3 *wv3 = NULL;
    if (SUCCEEDED(webview->lpVtbl->QueryInterface(webview, &IID_ICoreWebView2_3, (void **)&wv3)) && wv3) {
        wv3->lpVtbl->SetVirtualHostNameToFolderMapping(wv3, L"sn.local", g.ui_dir,
                                                       COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_ALLOW);
        wv3->lpVtbl->Release(wv3);
    }

    webview->lpVtbl->Navigate(webview, L"https://sn.local/index.html");

    controller->lpVtbl->put_IsVisible(controller, TRUE);
    ShowWindow(g.hwnd, g.maximized ? SW_SHOWMAXIMIZED : SW_SHOW);
    SetForegroundWindow(g.hwnd);
    return S_OK;
}

typedef HRESULT (STDAPICALLTYPE *PFN_CreateEnv)(PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions *,
                                                ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);

static void init_webview(void) {
    wchar_t loader[MAX_PATH + 32];
    path_join(loader, MAX_PATH + 32, g.exe_dir, L"WebView2Loader.dll");
    g.wv_loader = LoadLibraryW(loader);
    if (!g.wv_loader) {
        fatal_webview(HRESULT_FROM_WIN32(GetLastError()));
        PostQuitMessage(0);
        return;
    }
    PFN_CreateEnv fn = (PFN_CreateEnv)(void *)GetProcAddress(g.wv_loader, "CreateCoreWebView2EnvironmentWithOptions");
    if (!fn) {
        fatal_webview(E_FAIL);
        PostQuitMessage(0);
        return;
    }
    wchar_t udf[MAX_PATH * 2 + 32];
    path_join(udf, MAX_PATH * 2 + 32, g.local_dir, L"WebView2");
    ensure_dir(udf);
    HRESULT hr = fn(NULL, udf, NULL, &env_handler);
    if (FAILED(hr)) {
        fatal_webview(hr);
        PostQuitMessage(0);
    }
}

/* ------------------------------------------------------------------ */
/* Window procedure                                                    */
/* ------------------------------------------------------------------ */

static BOOL is_win11(void) {
    typedef struct {
        ULONG dwOSVersionInfoSize;
        ULONG dwMajorVersion;
        ULONG dwMinorVersion;
        ULONG dwBuildNumber;
        ULONG dwPlatformId;
        WCHAR szCSDVersion[128];
    } RtlOsInfo;
    typedef LONG (WINAPI *PFN_RtlGetVersion)(RtlOsInfo *);
    HMODULE nt = GetModuleHandleW(L"ntdll.dll");
    if (!nt) return FALSE;
    PFN_RtlGetVersion fn = (PFN_RtlGetVersion)(void *)GetProcAddress(nt, "RtlGetVersion");
    if (!fn) return FALSE;
    RtlOsInfo vi;
    ZeroMemory(&vi, sizeof(vi));
    vi.dwOSVersionInfoSize = sizeof(vi);
    if (fn(&vi) != 0) return FALSE;
    return vi.dwMajorVersion >= 10 && vi.dwBuildNumber >= 22000;
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
    case WM_CREATE: {
        g.hwnd = hwnd;
        BOOL dk = g.dark;
        DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, &dk, sizeof(dk));
        if (g.win11) {
            DWORD pref = DWMWCP_ROUND;
            DwmSetWindowAttribute(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, &pref, sizeof(pref));
        }
        return 0;
    }

    case WM_ERASEBKGND: {
        HDC dc = (HDC)wParam;
        RECT rc;
        GetClientRect(hwnd, &rc);
        FillRect(dc, &rc, g.bg_brush);
        return 1;
    }

    case WM_PAINT: {
        PAINTSTRUCT ps;
        HDC dc = BeginPaint(hwnd, &ps);
        RECT rc;
        GetClientRect(hwnd, &rc);
        FillRect(dc, &rc, g.bg_brush);
        EndPaint(hwnd, &ps);
        return 0;
    }

    case WM_NCCALCSIZE:
        if (wParam) return 0;
        break;

    case WM_NCHITTEST: {
        if (IsZoomed(hwnd) || IsIconic(hwnd)) return HTCLIENT;
        POINT pt = { (int)(short)LOWORD(lParam), (int)(short)HIWORD(lParam) };
        ScreenToClient(hwnd, &pt);
        RECT rc;
        GetClientRect(hwnd, &rc);
        int b = ring_size();
        BOOL left = pt.x < b;
        BOOL right = pt.x >= rc.right - b;
        BOOL top = pt.y < b;
        BOOL bottom = pt.y >= rc.bottom - b;
        if (top && left) return HTTOPLEFT;
        if (top && right) return HTTOPRIGHT;
        if (bottom && left) return HTBOTTOMLEFT;
        if (bottom && right) return HTBOTTOMRIGHT;
        if (left) return HTLEFT;
        if (right) return HTRIGHT;
        if (top) return HTTOP;
        if (bottom) return HTBOTTOM;
        return HTCLIENT;
    }

    case WM_GETMINMAXINFO: {
        MINMAXINFO *mmi = (MINMAXINFO *)lParam;
        int dpi = g.dpi > 0 ? g.dpi : 96;
        mmi->ptMinTrackSize.x = MulDiv(980, dpi, 96);
        mmi->ptMinTrackSize.y = MulDiv(680, dpi, 96);
        HMONITOR mon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        MONITORINFO mi;
        mi.cbSize = sizeof(mi);
        if (mon && GetMonitorInfoW(mon, &mi)) {
            mmi->ptMaxPosition.x = mi.rcWork.left - mi.rcMonitor.left;
            mmi->ptMaxPosition.y = mi.rcWork.top - mi.rcMonitor.top;
            mmi->ptMaxSize.x = mi.rcWork.right - mi.rcWork.left;
            mmi->ptMaxSize.y = mi.rcWork.bottom - mi.rcWork.top;
        }
        return 0;
    }

    case WM_SIZE:
        if (wParam != SIZE_MINIMIZED) {
            resize_webview();
            BOOL m = (wParam == SIZE_MAXIMIZED);
            if (m != g.maximized) {
                g.maximized = m;
                if (g.webview_ready) post_window_state();
            }
        }
        return 0;

    case WM_DPICHANGED: {
        g.dpi = HIWORD(wParam);
        RECT *rc = (RECT *)lParam;
        if (rc) SetWindowPos(hwnd, NULL, rc->left, rc->top, rc->right - rc->left, rc->bottom - rc->top,
                             SWP_NOZORDER | SWP_NOACTIVATE);
        set_webview_scale();
        resize_webview();
        return 0;
    }

    case WM_EXITSIZEMOVE:
        save_window_placement();
        return 0;

    case WM_TIMER:
        if (wParam == TIMER_STOP) {
            KillTimer(hwnd, TIMER_STOP);
            if (g.running && g.hProcess) TerminateProcess(g.hProcess, 1);
        }
        return 0;

    case WM_APP_LOG: {
        char *text = (char *)lParam;
        if (text) {
            post_log(text);
            free(text);
        }
        return 0;
    }

    case WM_APP_EXITED:
        on_process_exited((DWORD)wParam);
        return 0;

    case WM_APP_ADB: {
        AdbResult *r = (AdbResult *)lParam;
        if (r) {
            post_adb(r->task, r->launched, r->exit_code, r->output);
            free(r->task);
            free(r->output);
            free(r);
        }
        return 0;
    }

    case WM_CLOSE:
        if (g.running && g.hProcess) {
            close_mirror_windows(g.pid);
            if (WaitForSingleObject(g.hProcess, 1800) == WAIT_TIMEOUT) {
                TerminateProcess(g.hProcess, 1);
                WaitForSingleObject(g.hProcess, 500);
            }
        }
        save_window_placement();
        DestroyWindow(hwnd);
        return 0;

    case WM_DESTROY:
        KillTimer(hwnd, TIMER_STOP);
        g.webview_ready = FALSE;
        if (g.controller) {
            g.controller->lpVtbl->Close(g.controller);
            g.controller->lpVtbl->Release(g.controller);
            g.controller = NULL;
        }
        if (g.webview) {
            g.webview->lpVtbl->Release(g.webview);
            g.webview = NULL;
        }
        PostQuitMessage(0);
        return 0;

    default:
        return DefWindowProcW(hwnd, msg, wParam, lParam);
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

int WINAPI wWinMain(HINSTANCE hInst, HINSTANCE hPrev, PWSTR cmdLine, int nShow) {
    (void)hPrev; (void)cmdLine; (void)nShow;

    /* Belt & suspenders: the embedded manifest declares PerMonitorV2; call the API too
       so the process is never DPI-virtualized (which would blur WebView2 content). */
    {
        typedef BOOL (WINAPI *PFN_SetProcessDpiAwarenessContext)(HANDLE);
        HMODULE u32 = GetModuleHandleW(L"user32.dll");
        PFN_SetProcessDpiAwarenessContext set_ctx =
            u32 ? (PFN_SetProcessDpiAwarenessContext)(void *)GetProcAddress(u32, "SetProcessDpiAwarenessContext") : NULL;
        if (set_ctx) set_ctx((HANDLE)(INT_PTR)-4); /* DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 */
    }

    HRESULT co = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    (void)co;

    HANDLE mutex = CreateMutexW(NULL, TRUE, L"Screnova.Launcher.SingleInstance");
    if (mutex && GetLastError() == ERROR_ALREADY_EXISTS) {
        HWND ex = FindWindowW(L"ScrenovaMainWnd", NULL);
        if (ex) {
            ShowWindow(ex, SW_RESTORE);
            SetForegroundWindow(ex);
        }
        CloseHandle(mutex);
        return 0;
    }

    g.hInst = hInst;
    g.dark = TRUE;
    g.win11 = is_win11();
    g.dpi = GetDpiForSystem();

    DWORD n = GetModuleFileNameW(NULL, g.exe_dir, MAX_PATH);
    if (n == 0 || n >= MAX_PATH) wcopy(g.exe_dir, MAX_PATH, L".");
    wchar_t *slash = wcsrchr(g.exe_dir, L'\\');
    if (slash) *slash = 0;
    else wcopy(g.exe_dir, MAX_PATH, L".");
    path_join(g.ui_dir, MAX_PATH, g.exe_dir, L"ui");

    wchar_t appdata[MAX_PATH * 2];
    if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA, NULL, SHGFP_TYPE_CURRENT, appdata))) {
        wcopy(appdata, MAX_PATH * 2, g.exe_dir);
    }
    path_join(g.local_dir, MAX_PATH * 2, appdata, L"Screnova");
    ensure_dir(g.local_dir);
    path_join(g.ini_path, MAX_PATH * 2, g.local_dir, L"window.ini");
    apply_theme(TRUE);

    WNDCLASSEXW wc;
    ZeroMemory(&wc, sizeof(wc));
    wc.cbSize = sizeof(wc);
    wc.style = CS_HREDRAW | CS_VREDRAW | (g.win11 ? 0 : CS_DROPSHADOW);
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInst;
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = NULL;
    wc.lpszClassName = L"ScrenovaMainWnd";
    wc.hIcon = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(101), IMAGE_ICON,
                                 GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), 0);
    wc.hIconSm = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(101), IMAGE_ICON,
                                   GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), 0);
    if (!RegisterClassExW(&wc)) {
        if (mutex) CloseHandle(mutex);
        return 1;
    }

    RECT work;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &work, 0);
    int work_w = work.right - work.left;
    int work_h = work.bottom - work.top;
    int dpi = g.dpi > 0 ? g.dpi : 96;
    int def_w = MulDiv(1220, dpi, 96);
    int def_h = MulDiv(860, dpi, 96);
    int w = GetPrivateProfileIntW(L"window2", L"w", def_w, g.ini_path);
    int h = GetPrivateProfileIntW(L"window2", L"h", def_h, g.ini_path);
    if (w < 600 || w > 10000) w = def_w;
    if (h < 400 || h > 10000) h = def_h;
    int max_margin = MulDiv(24, dpi, 96);
    if (w > work_w - max_margin) w = work_w - max_margin;
    if (h > work_h - max_margin) h = work_h - max_margin;
    int x = work.left + (work_w - w) / 2;
    int y = work.top + (work_h - h) / 2;
    g.maximized = GetPrivateProfileIntW(L"window2", L"max", 0, g.ini_path) != 0;

    DWORD style = WS_POPUP | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX | WS_SYSMENU;
    HWND hwnd = CreateWindowExW(WS_EX_APPWINDOW, L"ScrenovaMainWnd", L"Screnova", style,
                                x, y, w, h, NULL, NULL, hInst, NULL);
    if (!hwnd) {
        if (mutex) CloseHandle(mutex);
        return 1;
    }
    g.hwnd = hwnd;
    g.log_done = CreateEventW(NULL, TRUE, FALSE, NULL);

    init_webview();

    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    if (g.log_done) CloseHandle(g.log_done);
    if (g.wv_loader) FreeLibrary(g.wv_loader);
    if (g.bg_brush) DeleteObject(g.bg_brush);
    if (mutex) CloseHandle(mutex);
    CoUninitialize();
    return 0;
}
