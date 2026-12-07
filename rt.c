/* rt.c - tiny orthographic ray tracer: primitives -> 32-direction sprite sheets.
 * Future C&C: copied from HumanZ's rt.c; adds PANEL (tech hull seams) and GLOW (unlit, for
 * lights and energy cores) textures, and an optional 8th argument ndir (default 32, buildings
 * use 1). Before that: started from Pine Drop's rt.c. Changes: DENIM, BLOTCH and RUST textures; CAMO, DENIM,
 * BLOTCH and RUST are evaluated in each primitive's own frame (plus a per-primitive offset),
 * so patterns stay on a moving limb instead of swimming across it between frames.
 * Direction di renders the model turned di*11.25 degrees counter-clockwise (seen from above),
 * so a model built facing +x faces screen-right in column 0 and screen-up in column 8.
 * Layers: a primitive with hold=1 is traced (it hides what is behind it and casts shadows) but
 * is not drawn, so one layer (a jacket, a rifle) can be rendered on its own and stacked over the
 * body sheet at draw time. Where a drawn pixel is more than .22 m nearer than a neighbouring hold
 * pixel, that hold pixel gets black at alpha 128: over the body this equals the 50% crease
 * darkening of a full render. With no hold primitives, output equals a plain render.
 * usage: rt scene.txt out.rgba W H anchorX anchorY pixelsPerMetre [ndir]
 * scene: nframes, then per frame: nprims, then one line per primitive:
 *   type tex hold idx cx cy cz sx sy sz R(9, row major) r1 g1 b1 r2 g2 b2 r3 g3 b3
 * idx is the primitive's index in the whole model, so texture offsets stay the same whichever
 * primitives a layer render includes.                                                      */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int NDIR = 32;
#define ELEV (35.0 * M_PI / 180.0)
enum { BOX, CYL, ELL, CONE };
enum { FLAT, CAMO, BRICK, WOOD, ROCK, LEAF, STRIPE, BIRCH, DENIM, BLOTCH, RUST, PANEL, GLOW };
typedef struct { double x, y, z; } V;
typedef struct { int type, tex, hold, idx; V c, s; double R[9], col[3][3], rad; } Prim;

static V add(V a, V b) { return (V){a.x+b.x, a.y+b.y, a.z+b.z}; }
static V sub(V a, V b) { return (V){a.x-b.x, a.y-b.y, a.z-b.z}; }
static V mul(V a, double k) { return (V){a.x*k, a.y*k, a.z*k}; }
static double dot(V a, V b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static V norm(V a) { return mul(a, 1.0 / sqrt(dot(a, a))); }
static V toLocal(const double *R, V v) { return (V){R[0]*v.x+R[3]*v.y+R[6]*v.z, R[1]*v.x+R[4]*v.y+R[7]*v.z, R[2]*v.x+R[5]*v.y+R[8]*v.z}; }
static V toModel(const double *R, V v) { return (V){R[0]*v.x+R[1]*v.y+R[2]*v.z, R[3]*v.x+R[4]*v.y+R[5]*v.z, R[6]*v.x+R[7]*v.y+R[8]*v.z}; }

#define TRY(tt, nx, ny, nz) do { double t_ = (tt); if (t_ > 1e-4 && t_ < best) { best = t_; *n = (V){nx, ny, nz}; } } while (0)

static double hitPrim(const Prim *p, V o, V d, V *n) {
    V oc = sub(p->c, o);
    double along = dot(oc, d);
    if (dot(oc, oc) - along*along > p->rad*p->rad) return 1e30;   /* bounding sphere */
    o = toLocal(p->R, sub(o, p->c)); d = toLocal(p->R, d);
    V s = p->s; double best = 1e30;
    if (p->type == BOX) {
        double oa[3] = {o.x,o.y,o.z}, da[3] = {d.x,d.y,d.z}, sa[3] = {s.x,s.y,s.z};
        double t0 = -1e30, t1 = 1e30; int axis = 0;
        for (int i = 0; i < 3; i++) {
            double inv = 1.0 / (fabs(da[i]) < 1e-9 ? 1e-9 : da[i]);
            double a = (-sa[i]-oa[i])*inv, b = (sa[i]-oa[i])*inv;
            if (a > b) { double q = a; a = b; b = q; }
            if (a > t0) { t0 = a; axis = i; }
            if (b < t1) t1 = b;
        }
        if (t0 <= t1) { double nn[3] = {0,0,0}; nn[axis] = da[axis] > 0 ? -1 : 1; TRY(t0, nn[0], nn[1], nn[2]); }
    } else if (p->type == ELL) {
        V O = {o.x/s.x, o.y/s.y, o.z/s.z}, D = {d.x/s.x, d.y/s.y, d.z/s.z};
        double a = dot(D,D), b = dot(O,D), c = dot(O,O) - 1, h = b*b - a*c;
        if (h >= 0) { double t = (-b - sqrt(h))/a; TRY(t, (O.x+t*D.x)/s.x, (O.y+t*D.y)/s.y, (O.z+t*D.z)/s.z); }
    } else if (p->type == CYL) {
        double r = s.x, hz = s.z;
        double a = d.x*d.x+d.y*d.y, b = o.x*d.x+o.y*d.y, c = o.x*o.x+o.y*o.y-r*r, h = b*b-a*c;
        if (h >= 0 && a > 1e-12) { double t = (-b - sqrt(h))/a; if (fabs(o.z+t*d.z) <= hz) TRY(t, o.x+t*d.x, o.y+t*d.y, 0); }
        if (fabs(d.z) > 1e-9) for (int k = -1; k <= 1; k += 2) {
            double t = (k*hz - o.z)/d.z, x = o.x+t*d.x, y = o.y+t*d.y;
            if (x*x+y*y <= r*r) TRY(t, 0, 0, k);
        }
    } else { /* cone: base radius s.x at z=-s.z, apex at z=+s.z */
        double k = s.x / (2*s.z), w = s.z - o.z;
        double a = d.x*d.x+d.y*d.y - k*k*d.z*d.z, b = o.x*d.x+o.y*d.y + k*k*w*d.z, c = o.x*o.x+o.y*o.y - k*k*w*w, h = b*b-a*c;
        if (h >= 0 && fabs(a) > 1e-12) for (int j = -1; j <= 1; j += 2) {
            double t = (-b + j*sqrt(h))/a, z = o.z+t*d.z;
            if (fabs(z) <= s.z) { double x = o.x+t*d.x, y = o.y+t*d.y; TRY(t, x, y, k*k*(s.z-z)); }
        }
        if (fabs(d.z) > 1e-9) { double t = (-s.z - o.z)/d.z, x = o.x+t*d.x, y = o.y+t*d.y; if (x*x+y*y <= s.x*s.x) TRY(t, 0, 0, -1); }
    }
    return best;
}

static int trace(const Prim *p, int np, V o, V d, double *tOut, V *nOut) {
    int id = -1; double best = 1e30; V n;
    for (int i = 0; i < np; i++) { double t = hitPrim(&p[i], o, d, &n); if (t < best) { best = t; id = i; *nOut = n; } }
    *tOut = best; return id;
}

/* ---- procedural textures ---- */
static double hash3(int x, int y, int z) {
    unsigned h = (unsigned)x*374761393u + (unsigned)y*668265263u + (unsigned)z*2147483647u;
    h = (h ^ (h >> 13)) * 1274126177u; return (h ^ (h >> 16)) / 4294967295.0;
}
static double vnoise(V p) {
    int x = floor(p.x), y = floor(p.y), z = floor(p.z);
    double fx = p.x-x, fy = p.y-y, fz = p.z-z, v = 0;
    for (int i = 0; i < 8; i++) {
        int a = i&1, b = (i>>1)&1, c = i>>2;
        v += hash3(x+a, y+b, z+c) * (a?fx:1-fx) * (b?fy:1-fy) * (c?fz:1-fz);
    }
    return v;
}
static int texture(const Prim *p, V m, V nl, V nm, double *rgb) {   /* returns 1 if unlit */
    V l = toLocal(p->R, sub(m, p->c));
    V lo = add(l, (V){p->idx*7.31, p->idx*3.17, p->idx*5.73});   /* stable on moving parts */
    int c = 0; double k = 1;
    switch (p->tex) {
    case CAMO: { double a = vnoise(mul(lo, 9)), b = vnoise(add(mul(lo, 11), (V){7,3,5})); c = a > .56 ? 1 : (b > .58 ? 2 : 0); } break;
    case DENIM: c = vnoise((V){lo.x*30, lo.y*30, lo.z*5}) > .62 ? 1 : (vnoise(mul(lo, 7)) > .7 ? 2 : 0); break;
    case BLOTCH: { double a = vnoise(mul(lo, 6)); c = a > .6 ? 1 : (vnoise(add(mul(lo, 15), (V){2,9,4})) > .7 ? 2 : 0); } break;
    case RUST: { double a = vnoise(mul(lo, 8)); c = a > .55 ? 1 : (vnoise(mul(lo, 23)) > .72 ? 2 : 0); } break;
    case BRICK: {
        /* model coordinates, 1/3 m bricks: courses line up across pieces placed on a 2 m grid */
        double u = fabs(nm.x) > fabs(nm.y) ? m.y : m.x, v = m.z;
        if (fabs(nm.z) > .9) v = m.y;
        double row = floor(v/.17), uu = u*3 + (((long)row)&1)*.5;
        if (v/.17 - row < .24 || uu - floor(uu) < .12) c = 1;
        else if (hash3((int)floor(uu), (int)row, 3) > .65) c = 2;
    } break;
    case WOOD:
        if (fabs(nl.z) > .9) c = ((int)(sqrt(l.x*l.x+l.y*l.y)/.055)) & 1;
        else c = vnoise((V){l.x*22, l.y*22, l.z*2.5}) > .55;
        break;
    case ROCK: { double a = vnoise(mul(m, 5)); c = a > .6 ? 1 : (vnoise(mul(m, 13)) > .66 ? 2 : 0); } break;
    case LEAF: { double a = vnoise(mul(m, 8)); c = a > .58 ? 1 : (a < .38 ? 2 : 0); } break;
    case STRIPE: c = ((int)floor((l.x + l.y + l.z)/.2)) & 1; break;
    case BIRCH: c = vnoise((V){l.x*6, l.y*6, l.z*14}) > .68; break;
    case PANEL: {
        /* hull plates: seams every .6 m in the primitive's own frame, the odd plate a shade off */
        double u = lo.x/.6, v = lo.y/.6, w = lo.z/.45;
        double fu = u-floor(u), fv = v-floor(v), fw = w-floor(w);
        if ((fabs(nl.x) < .9 && (fu < .05)) || (fabs(nl.y) < .9 && fv < .05) || (fabs(nl.z) < .9 && fw < .06)) c = 1;
        else if (hash3((int)floor(u), (int)floor(v), (int)floor(w)) > .8) c = 2;
    } break;
    case GLOW: c = vnoise(mul(lo, 14)) > .7; for (int i = 0; i < 3; i++) rgb[i] = p->col[c][i]; return 1;
    }
    for (int i = 0; i < 3; i++) rgb[i] = p->col[c][i]*k;
    return 0;
}

int main(int argc, char **argv) {
    if (argc != 8 && argc != 9) { fprintf(stderr, "usage: rt scene out W H ax ay ppm [ndir]\n"); return 1; }
    if (argc == 9) NDIR = atoi(argv[8]);
    FILE *f = fopen(argv[1], "r"); if (!f) { perror(argv[1]); return 1; }
    int W = atoi(argv[3]), H = atoi(argv[4]), ax = atoi(argv[5]), ay = atoi(argv[6]);
    double ppm = atof(argv[7]);
    int nf; if (fscanf(f, "%d", &nf) != 1) return 1;
    unsigned char *sheet = calloc((size_t)W*NDIR*H*nf, 4);
    double *depth = malloc(sizeof(double)*W*H);
    unsigned char *tmp = malloc((size_t)W*H*4), *st = malloc((size_t)W*H);   /* st: 0 empty, 1 hold, 2 drawn */
    static const int bayer[4][4] = {{0,8,2,10},{12,4,14,6},{3,11,1,9},{15,7,13,5}};
    static const double sub3[9][2] = {{.5,.5},{.17,.5},{.83,.5},{.5,.17},{.5,.83},{.17,.17},{.83,.17},{.17,.83},{.83,.83}};
    V dc = {0, cos(ELEV), -sin(ELEV)}, uc = {0, sin(ELEV), cos(ELEV)}, Lc = norm((V){-.55,-.35,.75});
    for (int fr = 0; fr < nf; fr++) {
        int np; if (fscanf(f, "%d", &np) != 1) return 1;
        Prim *P = malloc(sizeof(Prim)*np);
        for (int i = 0; i < np; i++) {
            Prim *p = &P[i]; int ok = 0;
            ok += fscanf(f, "%d %d %d %d %lf %lf %lf %lf %lf %lf", &p->type, &p->tex, &p->hold, &p->idx, &p->c.x,&p->c.y,&p->c.z, &p->s.x,&p->s.y,&p->s.z);
            for (int j = 0; j < 9; j++) ok += fscanf(f, "%lf", &p->R[j]);
            for (int j = 0; j < 9; j++) ok += fscanf(f, "%lf", &p->col[j/3][j%3]);
            if (ok != 28) { fprintf(stderr, "bad scene\n"); return 1; }
            V s = p->s;
            p->rad = p->type == ELL ? fmax(s.x, fmax(s.y, s.z)) : p->type == BOX ? sqrt(dot(s,s)) : sqrt(s.x*s.x + s.z*s.z);
        }
        for (int di = 0; di < NDIR; di++) {
            double a = di * 2*M_PI/NDIR, ca = cos(a), sa = sin(a);
            #define UNROT(v) ((V){ca*(v).x + sa*(v).y, -sa*(v).x + ca*(v).y, (v).z})
            V d = UNROT(dc), L = UNROT(Lc);
            memset(tmp, 0, (size_t)W*H*4);
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
                int id[9], hits = 0; double t[9]; V n[9], org[9];
                for (int k = 0; k < 9; k++) {
                    double cx = (x + sub3[k][0] - ax)/ppm, cy = (ay - (y + sub3[k][1]))/ppm;
                    V oc = add(add((V){cx,0,0}, mul(uc, cy)), mul(dc, -30));
                    org[k] = UNROT(oc);
                    id[k] = trace(P, np, org[k], d, &t[k], &n[k]);
                    if (id[k] >= 0) hits++;
                }
                depth[y*W+x] = 1e30; st[y*W+x] = 0;
                if (hits < 4) continue;
                int pick = -1, bc = 0;
                for (int k = 0; k < 9; k++) if (id[k] >= 0) {
                    int c = 0; for (int j = 0; j < 9; j++) c += id[j] == id[k];
                    if (c > bc) { bc = c; pick = k; }
                }
                const Prim *p = &P[id[pick]];
                if (p->hold) { st[y*W+x] = 1; depth[y*W+x] = t[pick]; continue; }
                V hit = add(org[pick], mul(d, t[pick])), nl = norm(n[pick]), nm = norm(toModel(p->R, nl));
                double rgb[3];
                if (texture(p, hit, nl, nm, rgb)) {
                    unsigned char *px = &tmp[(y*W+x)*4];
                    for (int i = 0; i < 3; i++) px[i] = fmin(255, rgb[i]);
                    px[3] = 255; depth[y*W+x] = t[pick]; st[y*W+x] = 2; continue;
                }
                double diff = fmax(0, dot(nm, L)), tt; V nn;
                if (diff > 0 && trace(P, np, add(hit, mul(nm, .004)), L, &tt, &nn) >= 0) diff *= .15;
                double I = .55 + .65*diff + .08*nm.z;
                double q = floor(I*6 + (bayer[y&3][x&3] + .5)/16.0 - .5 + .5) / 6.0;
                unsigned char *px = &tmp[(y*W+x)*4];
                for (int i = 0; i < 3; i++) px[i] = fmin(255, rgb[i]*q);
                px[3] = 255; depth[y*W+x] = t[pick]; st[y*W+x] = 2;
            }
            /* outlines: silhouette plus depth creases */
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
                unsigned char *out = &sheet[(((size_t)(fr*H+y))*W*NDIR + di*W + x)*4];
                memcpy(out, &tmp[(y*W+x)*4], 4);
                static const int nb[4][2] = {{1,0},{-1,0},{0,1},{0,-1}};
                for (int k = 0; k < 4; k++) {
                    int X = x+nb[k][0], Y = y+nb[k][1];
                    if (X < 0 || Y < 0 || X >= W || Y >= H || st[Y*W+X] != 2) continue;
                    int me = st[y*W+x]; double gap = depth[y*W+x] - depth[Y*W+X];
                    if (me == 0) { out[0]=24; out[1]=18; out[2]=28; out[3]=255; break; }
                    if (me == 1 && gap > .22) { out[0]=out[1]=out[2]=0; out[3]=128; break; }
                    if (me == 2 && gap > .22) { for (int i = 0; i < 3; i++) out[i] = out[i]*.5; break; }
                }
            }
        }
        free(P);
        fprintf(stderr, "frame %d/%d\r", fr+1, nf);
    }
    FILE *o = fopen(argv[2], "wb"); fwrite(sheet, 4, (size_t)W*NDIR*H*nf, o); fclose(o); fclose(f);
    return 0;
}
