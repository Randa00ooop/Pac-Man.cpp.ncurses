/*
 * PAC-MAN - C++ Terminal Game
 * Kompilasi : g++ -o pacman pacman.cpp -lncurses
 * Jalankan  : ./pacman
 *
 * Kontrol:
 *   W / Arrow Up    = ke atas
 *   S / Arrow Down  = ke bawah
 *   A / Arrow Left  = ke kiri
 *   D / Arrow Right = ke kanan
 *   Q               = keluar
 *   P               = pause
 */

#include <ncurses.h>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <vector>
#include <string>
#include <unistd.h>

// ─── Ukuran peta ──────────────────────────────────────────────────────────────
static const int ROWS = 23;
static const int COLS = 21;

// ─── Simbol tampilan ──────────────────────────────────────────────────────────
static const char WALL    = '#';
static const char DOT     = '.';
static const char POWER   = 'o';
static const char EMPTY   = ' ';
static const char PACMAN  = 'C';
static const char GHOST   = 'G';
static const char SCARED  = 'S';   // hantu ketakutan

// ─── Warna (pasangan ncurses) ─────────────────────────────────────────────────
#define C_WALL      1
#define C_DOT       2
#define C_POWER     3
#define C_PACMAN    4
#define C_GHOST1    5
#define C_GHOST2    6
#define C_GHOST3    7
#define C_GHOST4    8
#define C_SCARED    9
#define C_TEXT      10
#define C_SCORE     11
#define C_TITLE     12

// ─── Peta dasar (0=kosong, 1=tembok, 2=dot, 3=power) ─────────────────────────
static int BASE_MAP[ROWS][COLS] = {
    {1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1},
    {1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1},
    {1,3,1,1,2,1,1,1,2,1,1,1,2,1,1,1,2,1,1,3,1},
    {1,2,1,1,2,1,1,1,2,1,1,1,2,1,1,1,2,1,1,2,1},
    {1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1},
    {1,2,1,1,2,1,2,1,1,1,1,1,1,1,2,1,2,1,1,2,1},
    {1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1},
    {1,1,1,1,2,1,1,1,0,0,0,0,0,1,1,1,2,1,1,1,1},
    {0,0,0,1,2,1,0,0,0,0,0,0,0,0,0,1,2,1,0,0,0},
    {1,1,1,1,2,1,0,1,1,1,0,1,1,1,0,1,2,1,1,1,1},
    {0,0,0,0,2,0,0,1,0,0,0,0,0,1,0,0,2,0,0,0,0},
    {1,1,1,1,2,1,0,1,1,1,1,1,1,1,0,1,2,1,1,1,1},
    {0,0,0,1,2,1,0,0,0,0,0,0,0,0,0,1,2,1,0,0,0},
    {1,1,1,1,2,1,0,1,1,1,1,1,1,1,0,1,2,1,1,1,1},
    {1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1},
    {1,2,1,1,2,1,1,1,2,1,1,1,2,1,1,1,2,1,1,2,1},
    {1,3,2,1,2,2,2,2,2,2,0,2,2,2,2,2,2,1,2,3,1},
    {1,1,2,1,2,1,2,1,1,1,1,1,1,1,2,1,2,1,2,1,1},
    {1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1},
    {1,2,1,1,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,2,1},
    {1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1},
    {1,2,1,1,1,1,2,1,1,1,0,1,1,1,2,1,1,1,1,2,1},
    {1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1},
};

// ─── Struct ───────────────────────────────────────────────────────────────────
struct Pos { int r, c; };

struct Ghost {
    Pos pos;
    int dr, dc;
    int colorPair;
    bool frightened;
    bool eaten;
    int scatterTimer;
};

struct Pacman {
    Pos pos;
    int dr, dc;
    int nextDr, nextDc;
    int mouthFrame;       // animasi mulut: 0-3
    int mouthDir;
};

// ─── State global ─────────────────────────────────────────────────────────────
int  gMap[ROWS][COLS];
int  gScore       = 0;
int  gHighScore   = 0;
int  gLives       = 3;
int  gLevel       = 1;
int  gDotsLeft    = 0;
int  gFrightTime  = 0;     // sisa tick ketakutan
int  gGhostEatMul = 1;     // multiplier makan hantu (200,400,800,1600)
bool gGameOver    = false;
bool gWon         = false;
bool gPaused      = false;
bool gRunning     = true;

Pacman    gPac;
Ghost     gGhosts[4];
int       gOffR   = 1;     // offset baris layar
int       gOffC   = 2;     // offset kolom layar

// ─── Prototypes ───────────────────────────────────────────────────────────────
void initColors();
void initMap();
void initEntities();
void drawAll(WINDOW* win);
void drawMap(WINDOW* win);
void drawPacman(WINDOW* win);
void drawGhosts(WINDOW* win);
void drawHUD(WINDOW* win);
void movePacman();
void moveGhosts();
bool isWall(int r, int c);
bool canMove(int r, int c);
void checkCollisions();
void resetPositions();
void showMessage(WINDOW* win, const std::string& msg, const std::string& sub);
int  countDots();
void handleInput(int ch);
Pos  randomMove(const Ghost& g);
Pos  chaseMove(const Ghost& g);

// ─── Main ─────────────────────────────────────────────────────────────────────
int main() {
    srand((unsigned)time(nullptr));

    // Init ncurses
    initscr();
    cbreak();
    noecho();
    keypad(stdscr, TRUE);
    nodelay(stdscr, TRUE);
    curs_set(0);
    start_color();
    initColors();

    // Window game
    int winH = ROWS + 5;
    int winW = COLS * 2 + 6;
    int startY = (LINES - winH) / 2;
    int startX = (COLS_) / 2;  // akan di-override
    startX = (COLS - winW) / 2;  // COLS = ncurses macro
    if(startX < 0) startX = 0;
    if(startY < 0) startY = 0;

    WINDOW* win = newwin(winH, winW, startY, startX);

    initMap();
    initEntities();

    // Tick speed (microseconds)
    int tickUs = 200000;

    // ── Loop utama ─────────────────────────────────────────────────────────────
    while(gRunning) {
        int ch = getch();
        if(ch == 'q' || ch == 'Q') { gRunning = false; break; }

        if(gGameOver || gWon) {
            // Tampilkan layar akhir
            werase(win);
            box(win, 0, 0);
            if(gWon)
                showMessage(win, "  MENANG!  ", "Tekan ENTER untuk main lagi");
            else
                showMessage(win, "GAME OVER", "Tekan ENTER untuk main lagi");
            wrefresh(win);

            if(ch == '\n' || ch == KEY_ENTER || ch == ' ') {
                gScore     = 0;
                gLives     = 3;
                gLevel     = 1;
                gGameOver  = false;
                gWon       = false;
                initMap();
                initEntities();
            }
            usleep(100000);
            continue;
        }

        if(ch == 'p' || ch == 'P') gPaused = !gPaused;

        if(!gPaused) {
            handleInput(ch);
            movePacman();
            moveGhosts();
            checkCollisions();
            if(gDotsLeft <= 0) {
                gWon   = true;
                if(gScore > gHighScore) gHighScore = gScore;
            }
        }

        werase(win);
        box(win, 0, 0);
        drawAll(win);
        if(gPaused) {
            // Overlay PAUSE
            wattron(win, COLOR_PAIR(C_TITLE) | A_BOLD);
            int mr = winH / 2;
            int mc = (winW - 7) / 2;
            mvwprintw(win, mr, mc, "- PAUSE -");
            wattroff(win, COLOR_PAIR(C_TITLE) | A_BOLD);
        }
        wrefresh(win);
        usleep(tickUs);
    }

    delwin(win);
    endwin();
    return 0;
}

// ─── Implementasi ──────────────────────────────────────────────────────────────

void initColors() {
    init_pair(C_WALL,   COLOR_BLUE,    COLOR_BLACK);
    init_pair(C_DOT,    COLOR_WHITE,   COLOR_BLACK);
    init_pair(C_POWER,  COLOR_WHITE,   COLOR_BLACK);
    init_pair(C_PACMAN, COLOR_YELLOW,  COLOR_BLACK);
    init_pair(C_GHOST1, COLOR_RED,     COLOR_BLACK);
    init_pair(C_GHOST2, COLOR_MAGENTA, COLOR_BLACK);
    init_pair(C_GHOST3, COLOR_CYAN,    COLOR_BLACK);
    init_pair(C_GHOST4, COLOR_WHITE,   COLOR_BLACK);
    init_pair(C_SCARED, COLOR_BLUE,    COLOR_BLACK);
    init_pair(C_TEXT,   COLOR_WHITE,   COLOR_BLACK);
    init_pair(C_SCORE,  COLOR_YELLOW,  COLOR_BLACK);
    init_pair(C_TITLE,  COLOR_CYAN,    COLOR_BLACK);
}

void initMap() {
    gDotsLeft = 0;
    for(int r = 0; r < ROWS; r++)
        for(int c = 0; c < COLS; c++) {
            gMap[r][c] = BASE_MAP[r][c];
            if(gMap[r][c] == 2 || gMap[r][c] == 3) gDotsLeft++;
        }
}

void initEntities() {
    // Pac-Man mulai di row 16, col 10
    gPac = { {16, 10}, 0, -1, 0, -1, 0, 1 };

    // 4 hantu mulai di kandang tengah
    int ghostColors[4] = { C_GHOST1, C_GHOST2, C_GHOST3, C_GHOST4 };
    int startC[4]      = { 9, 11, 9, 11 };
    int startR[4]      = { 10, 10, 11, 11 };
    int startDC[4]     = { -1, 1, -1, 1 };

    for(int i = 0; i < 4; i++) {
        gGhosts[i].pos          = { startR[i], startC[i] };
        gGhosts[i].dr           = 0;
        gGhosts[i].dc           = startDC[i];
        gGhosts[i].colorPair    = ghostColors[i];
        gGhosts[i].frightened   = false;
        gGhosts[i].eaten        = false;
        gGhosts[i].scatterTimer = i * 30;  // jeda keluar kandang
    }

    gFrightTime  = 0;
    gGhostEatMul = 1;
}

bool isWall(int r, int c) {
    if(r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return (gMap[r][c] == 1);
}

bool canMove(int r, int c) {
    if(r < 0 || r >= ROWS) return false;
    // Tunnel horizontal (baris 10)
    if(c < 0)    return true;
    if(c >= COLS) return true;
    return !isWall(r, c);
}

void handleInput(int ch) {
    switch(ch) {
        case KEY_UP:    case 'w': case 'W': gPac.nextDr = -1; gPac.nextDc =  0; break;
        case KEY_DOWN:  case 's': case 'S': gPac.nextDr =  1; gPac.nextDc =  0; break;
        case KEY_LEFT:  case 'a': case 'A': gPac.nextDr =  0; gPac.nextDc = -1; break;
        case KEY_RIGHT: case 'd': case 'D': gPac.nextDr =  0; gPac.nextDc =  1; break;
    }
}

void movePacman() {
    // Animasi mulut
    gPac.mouthFrame += gPac.mouthDir;
    if(gPac.mouthFrame >= 3 || gPac.mouthFrame <= 0) gPac.mouthDir *= -1;

    int nr = gPac.pos.r + gPac.nextDr;
    int nc = gPac.pos.c + gPac.nextDc;

    // Coba arah baru dulu
    if(canMove(nr, nc)) {
        gPac.dr = gPac.nextDr;
        gPac.dc = gPac.nextDc;
    }

    // Gerak ke arah saat ini
    nr = gPac.pos.r + gPac.dr;
    nc = gPac.pos.c + gPac.dc;

    if(!canMove(nr, nc)) return;

    // Tunnel wrap
    if(nc < 0)    nc = COLS - 1;
    if(nc >= COLS) nc = 0;

    gPac.pos.r = nr;
    gPac.pos.c = nc;

    // Makan dot
    int cell = gMap[gPac.pos.r][gPac.pos.c];
    if(cell == 2) {
        gMap[gPac.pos.r][gPac.pos.c] = 0;
        gScore    += 10;
        gDotsLeft--;
    } else if(cell == 3) {
        gMap[gPac.pos.r][gPac.pos.c] = 0;
        gScore    += 50;
        gDotsLeft--;
        // Aktifkan fright mode
        gFrightTime  = 40;
        gGhostEatMul = 1;
        for(int i = 0; i < 4; i++) {
            if(!gGhosts[i].eaten) gGhosts[i].frightened = true;
        }
    }

    if(gFrightTime > 0) {
        gFrightTime--;
        if(gFrightTime == 0) {
            for(int i = 0; i < 4; i++) {
                gGhosts[i].frightened = false;
                gGhosts[i].eaten      = false;
            }
        }
    }
}

// ─── AI hantu sederhana ───────────────────────────────────────────────────────
Pos randomMove(const Ghost& g) {
    int dirs[4][2] = {{-1,0},{1,0},{0,-1},{0,1}};
    int order[4]   = {0,1,2,3};
    // Acak urutan
    for(int i = 3; i > 0; i--) {
        int j = rand() % (i+1);
        int tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }
    for(int i = 0; i < 4; i++) {
        int dr = dirs[order[i]][0];
        int dc = dirs[order[i]][1];
        int nr = g.pos.r + dr;
        int nc = g.pos.c + dc;
        // Jangan balik arah kecuali terpaksa
        if(dr == -g.dr && dc == -g.dc) continue;
        if(canMove(nr, nc)) return {nr, nc};
    }
    // Terpaksa balik
    int nr = g.pos.r - g.dr;
    int nc = g.pos.c - g.dc;
    if(canMove(nr, nc)) return {nr, nc};
    return g.pos;
}

Pos chaseMove(const Ghost& g) {
    // Kejar Pac-Man dengan BFS sederhana (menghindari backtrack)
    int dirs[4][2] = {{-1,0},{1,0},{0,-1},{0,1}};
    int bestDr = g.dr, bestDc = g.dc;
    int bestDist = 9999;

    for(int i = 0; i < 4; i++) {
        int dr = dirs[i][0];
        int dc = dirs[i][1];
        if(dr == -g.dr && dc == -g.dc) continue; // tidak balik arah
        int nr = g.pos.r + dr;
        int nc = g.pos.c + dc;
        if(!canMove(nr, nc)) continue;
        int dist = abs(nr - gPac.pos.r) + abs(nc - gPac.pos.c);
        if(dist < bestDist) {
            bestDist = dist;
            bestDr   = dr;
            bestDc   = dc;
        }
    }
    int nr = g.pos.r + bestDr;
    int nc = g.pos.c + bestDc;
    if(canMove(nr, nc)) return {nr, nc};
    return randomMove(g);
}

void moveGhosts() {
    for(int i = 0; i < 4; i++) {
        Ghost& g = gGhosts[i];

        // Tunggu di kandang dulu
        if(g.scatterTimer > 0) { g.scatterTimer--; continue; }

        Pos next;
        if(g.frightened)
            next = randomMove(g);
        else if(i == 0 || i == 2)  // Blinky & Inky: kejar
            next = chaseMove(g);
        else                        // Pinky & Clyde: random
            next = randomMove(g);

        // Tunnel wrap
        if(next.c < 0)     next.c = COLS - 1;
        if(next.c >= COLS) next.c = 0;

        g.dr     = next.r - g.pos.r;
        g.dc     = next.c - g.pos.c;
        // Normalisasi tunnel wrap
        if(g.dc >  1) g.dc = -1;
        if(g.dc < -1) g.dc =  1;

        g.pos = next;
    }
}

void checkCollisions() {
    for(int i = 0; i < 4; i++) {
        Ghost& g = gGhosts[i];
        if(g.pos.r == gPac.pos.r && g.pos.c == gPac.pos.c) {
            if(g.frightened) {
                // Makan hantu
                int pts = 200 * gGhostEatMul;
                gScore      += pts;
                gGhostEatMul *= 2;
                g.frightened = false;
                g.eaten      = true;
                // Reset hantu ke kandang
                g.pos        = { 10, 9 + i };
                g.dr         = 0;
                g.dc         = (i % 2 == 0) ? 1 : -1;
                g.scatterTimer = 20;
            } else if(!g.eaten) {
                // Pac-Man mati
                gLives--;
                if(gScore > gHighScore) gHighScore = gScore;
                if(gLives <= 0) {
                    gGameOver = true;
                } else {
                    resetPositions();
                }
                return;
            }
        }
    }
}

void resetPositions() {
    gPac = { {16, 10}, 0, -1, 0, -1, 0, 1 };
    gFrightTime  = 0;
    gGhostEatMul = 1;

    int startC[4] = { 9, 11, 9, 11 };
    int startR[4] = { 10, 10, 11, 11 };
    int startDC[4]= { -1, 1, -1, 1 };
    for(int i = 0; i < 4; i++) {
        gGhosts[i].pos          = { startR[i], startC[i] };
        gGhosts[i].dr           = 0;
        gGhosts[i].dc           = startDC[i];
        gGhosts[i].frightened   = false;
        gGhosts[i].eaten        = false;
        gGhosts[i].scatterTimer = i * 20;
    }
}

// ─── Render ───────────────────────────────────────────────────────────────────
void drawAll(WINDOW* win) {
    drawHUD(win);
    drawMap(win);
    drawGhosts(win);
    drawPacman(win);
}

void drawHUD(WINDOW* win) {
    // Judul
    wattron(win, COLOR_PAIR(C_TITLE) | A_BOLD);
    mvwprintw(win, 0, 2, " PAC-MAN ");
    wattroff(win, COLOR_PAIR(C_TITLE) | A_BOLD);

    // Skor & nyawa
    wattron(win, COLOR_PAIR(C_SCORE) | A_BOLD);
    mvwprintw(win, 1, 2, "SKOR: %-6d  REKOR: %-6d  LEVEL: %d",
              gScore, gHighScore, gLevel);
    wattroff(win, COLOR_PAIR(C_SCORE) | A_BOLD);

    // Ikon nyawa
    wattron(win, COLOR_PAIR(C_PACMAN) | A_BOLD);
    mvwprintw(win, 2, 2, "NYAWA: ");
    for(int i = 0; i < gLives; i++) waddch(win, 'C');
    wattroff(win, COLOR_PAIR(C_PACMAN) | A_BOLD);
}

void drawMap(WINDOW* win) {
    for(int r = 0; r < ROWS; r++) {
        for(int c = 0; c < COLS; c++) {
            int cell = gMap[r][c];
            int wr   = r + gOffR + 2; // +2 untuk HUD
            int wc   = c * 2 + gOffC;

            switch(cell) {
                case 1: // Tembok
                    wattron(win, COLOR_PAIR(C_WALL) | A_BOLD);
                    mvwprintw(win, wr, wc, "##");
                    wattroff(win, COLOR_PAIR(C_WALL) | A_BOLD);
                    break;
                case 2: // Dot
                    wattron(win, COLOR_PAIR(C_DOT));
                    mvwprintw(win, wr, wc, " .");
                    wattroff(win, COLOR_PAIR(C_DOT));
                    break;
                case 3: // Power pellet
                    wattron(win, COLOR_PAIR(C_POWER) | A_BOLD);
                    mvwprintw(win, wr, wc, " o");
                    wattroff(win, COLOR_PAIR(C_POWER) | A_BOLD);
                    break;
                default: // Kosong
                    mvwprintw(win, wr, wc, "  ");
                    break;
            }
        }
    }
}

void drawPacman(WINDOW* win) {
    int wr = gPac.pos.r + gOffR + 2;
    int wc = gPac.pos.c * 2 + gOffC;

    // Animasi mulut: 0=tutup penuh, 1=sedikit buka, 2=buka lebar, 3=sedikit buka
    const char* frames[] = { "OO", "()","CO", "C<" };
    const char* sym = (gPac.dr < 0) ? " ^" :
                      (gPac.dr > 0) ? " v" :
                      (gPac.dc > 0) ? " >" : " <";
    // Pilih frame berdasarkan mouthFrame
    (void)frames; // suppress warning

    wattron(win, COLOR_PAIR(C_PACMAN) | A_BOLD);
    if(gPac.mouthFrame <= 1)
        mvwprintw(win, wr, wc, " O");
    else
        mvwprintw(win, wr, wc, "%s", sym);
    wattroff(win, COLOR_PAIR(C_PACMAN) | A_BOLD);
}

void drawGhosts(WINDOW* win) {
    const char* ghostSyms[] = { "BL", "PK", "IK", "CL" }; // Blinky, Pinky, Inky, Clyde

    for(int i = 0; i < 4; i++) {
        Ghost& g = gGhosts[i];
        int wr = g.pos.r + gOffR + 2;
        int wc = g.pos.c * 2 + gOffC;

        if(g.frightened) {
            // Berkedip saat hampir habis
            bool blink = (gFrightTime < 10 && (gFrightTime % 4 < 2));
            if(blink)
                wattron(win, COLOR_PAIR(C_TEXT) | A_BOLD);
            else
                wattron(win, COLOR_PAIR(C_SCARED) | A_BOLD);
            mvwprintw(win, wr, wc, " S");
            wattroff(win, blink ? COLOR_PAIR(C_TEXT) : COLOR_PAIR(C_SCARED) | A_BOLD);
        } else if(g.eaten) {
            wattron(win, COLOR_PAIR(C_TEXT));
            mvwprintw(win, wr, wc, " X");
            wattroff(win, COLOR_PAIR(C_TEXT));
        } else {
            wattron(win, COLOR_PAIR(g.colorPair) | A_BOLD);
            mvwprintw(win, wr, wc, "%s", ghostSyms[i]);
            wattroff(win, COLOR_PAIR(g.colorPair) | A_BOLD);
        }
    }
}

void showMessage(WINDOW* win, const std::string& msg, const std::string& sub) {
    int winH, winW;
    getmaxyx(win, winH, winW);
    int mr = winH / 2;
    int mc1 = (winW - (int)msg.size()) / 2;
    int mc2 = (winW - (int)sub.size()) / 2;

    wattron(win, COLOR_PAIR(C_TITLE) | A_BOLD);
    mvwprintw(win, mr,   mc1, "%s", msg.c_str());
    wattroff(win, COLOR_PAIR(C_TITLE) | A_BOLD);

    wattron(win, COLOR_PAIR(C_TEXT));
    mvwprintw(win, mr+2, mc2, "%s", sub.c_str());
    wattroff(win, COLOR_PAIR(C_TEXT));
}

int countDots() {
    int cnt = 0;
    for(int r=0;r<ROWS;r++) for(int c=0;c<COLS;c++)
        if(gMap[r][c]==2||gMap[r][c]==3) cnt++;
    return cnt;
}
