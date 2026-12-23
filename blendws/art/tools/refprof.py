# arm/shoulder profile of a reference mesh (Meshy shape refs, arms hanging), normalised by its own arm length L (armpit .. fingertip):
# per horizontal slice below the armpit: arm centroid (x lateral from the body midline, y) and radius per 16 angle bins; above the
# armpit: the outer lateral extent; plus the top contour (shoulder/trap line) per lateral bin. Both sides pooled (mirrored).
# usage: python3 refprof.py -- "<Race> - Masculine.glb" out.json   (refs decoded with unpack.mjs into /tmp/refu)
import sys, json, numpy as np, bpy
def profile(P, zmax_frac=0.76, link=0.02):
    z0, z1 = P[:, 2].min(), P[:, 2].max(); H = z1 - z0; xm = np.median(P[:, 0]); P = P.copy(); P[:, 0] -= xm
    Q = np.concatenate([P, P * [-1, 1, 1]]); Q = Q[Q[:, 0] > 0]
    dz = 0.006 * H; zs = np.arange(z0 + zmax_frac * H, z0 + 0.3 * H, -dz); rows = []
    for zc in zs:
        S = Q[np.abs(Q[:, 2] - zc) < dz * 1.2]
        if len(S) < 20: rows.append(None); continue
        from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
        pr = cKDTree(S[:, :2]).query_pairs(link * H, output_type='ndarray'); import scipy.sparse as sp
        n_, lab = connected_components(sp.coo_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), shape=(len(S), len(S))), directed=False)
        io = lab[np.argmax(S[:, 0])]; A = S[lab == io]
        sep = A[:, 0].min() > 0.06 * H and len(A) >= 12   # the outermost blob does not reach the body core: a free arm
        rows.append((zc, S, A if sep else None, S[:, 0].max()))
    # armpit: first separated slice from the top that stays separated for 5 slices
    ia = next(k for k in range(len(rows) - 5) if all(r is not None and r[2] is not None for r in rows[k:k + 5]))
    z_ap = rows[ia][0]; arm = []
    if __name__ == '__main__': print('PAT', ''.join('-' if r is None or r[2] is None else 'G' for r in rows), 'ia', ia)
    px = None; miss = 0
    for k in range(ia, len(rows)):
        r = rows[k]
        if r is None or r[2] is None:
            miss += 1
            if miss > 4: break
            continue
        A = r[2]; cx = A[:, 0].mean()
        if px is not None and cx < px - 0.025 * H: break   # jumped onto the leg
        miss = 0; px = cx if px is None else 0.7 * px + 0.3 * cx; arm.append((r[0], A))
    z_ft = min(A[:, 2].min() for _, A in arm)
    # shoulder top (pose-independent landmark): top of the deltoid = highest point beyond 80% of the max shoulder width
    U = Q[(Q[:, 2] > z0 + 0.65 * H) & (Q[:, 2] < z0 + 0.8 * H)]; xmax = U[:, 0].max(); z_st = Q[(Q[:, 0] > 0.8 * xmax) & (Q[:, 2] < z0 + 0.85 * H), 2].max()
    z_sep = z_ap; z_ap = z_st; L = z_ap - z_ft
    out = {'L': float(L), 'H': float(H), 'zap': float(z_ap), 'zsep': float(z_sep), 'xmax': float(xmax), 'slices': [], 'ext': [], 'top': []}
    for zc, A in arm:
        c = A[:, :2].mean(0); d = A[:, :2] - c; phi = np.arctan2(d[:, 1], d[:, 0]); r = np.linalg.norm(d, axis=1); bins = ((phi + np.pi) / (2 * np.pi) * 16).astype(int) % 16
        rr = [float(np.percentile(r[bins == b], 90)) / L if (bins == b).sum() >= 3 else None for b in range(16)]
        out['slices'].append({'s': float((z_ap - zc) / L), 'cx': float(c[0] / L), 'cy': float(c[1] / L), 'r': rr})
    for r in rows:
        if r is not None and r[0] >= z_sep: out['ext'].append({'s': float((z_ap - r[0]) / L), 'x': float(r[3] / L)})
    T = Q[(Q[:, 2] > z_ap - 0.02 * H)]
    for xb in np.arange(0.0, 0.7, 0.02):
        m = (T[:, 0] / L >= xb) & (T[:, 0] / L < xb + 0.02)
        if m.sum() > 5: out['top'].append({'x': float(xb + 0.01), 'z': float((T[m, 2].max() - z_ap) / L)})
    return out
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/tmp/refu/' + a[0])
    P = np.concatenate([np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]) for o in bpy.data.objects if o.type == 'MESH'])
    o = profile(P); json.dump(o, open(a[1], 'w')); print('L', round(o['L'], 3), 'Lfrac', round(o['L'] / o['H'], 3), 'H', round(o['H'], 3), 'slices', len(o['slices']), 'ext', len(o['ext']))
