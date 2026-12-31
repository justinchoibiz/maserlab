"""Two-spin Tavis-Cummings Lindblad benchmark. Requires only Python and NumPy.

The working unit of time is one microsecond. Model inputs are illustrative.
Run python3 lindblad.py to check the solution and regenerate results.csv.
"""
import csv
from pathlib import Path
import numpy as np

KAPPA = 1.0    # photon NUMBER loss rate, inverse microseconds
GAMMA = 0.1    # per-spin downward rate, inverse microseconds
G = 0.35       # single-spin coupling, radians per microsecond
PUMP = 0.5     # per-spin upward rate, inverse microseconds


def check(condition, message):
    if not condition:
        raise ArithmeticError(message)


def solve(nmax, pump, g=G):
    """Return a stationary-state summary for Fock states 0 through nmax."""
    if nmax < 1 or int(nmax) != nmax or pump < 0 or g < 0:
        raise ValueError("Invalid cutoff, pump, or coupling")

    # Tensor order |photon, spin 1, spin 2>. Each spin basis is |g>, |e>.
    mode = np.diag(np.sqrt(np.arange(1, nmax + 1)), k=1)
    a = np.kron(mode, np.eye(4))
    lower = np.array([[0., 1.], [0., 0.]])
    spins = [np.kron(np.eye(nmax + 1), s) for s in
             (np.kron(lower, np.eye(2)), np.kron(np.eye(2), lower))]
    adag = a.T
    photon = adag @ a
    excited = sum(s.T @ s for s in spins)
    h = g * sum(adag @ s + a @ s.T for s in spins)  # H / hbar
    jumps = [np.sqrt(KAPPA) * a]
    for sm in spins:
        jumps += [np.sqrt(GAMMA) * sm, np.sqrt(pump) * sm.T]

    # Phase symmetry permits a stationary rho with equal total excitation
    # on bra and ket. Retain all coherences inside each excitation sector.
    d = len(a)
    charge = np.rint(np.diag(photon + excited)).astype(int)
    i, j = np.where(charge[:, None] == charge[None, :])
    eye = np.eye(d)

    def left_right(x, y):
        # Matrix coefficients of rho -> x @ rho @ y in the selected basis.
        return x[i[:, None], i] * y[j, j[:, None]]

    loss = sum(L.conj().T @ L for L in jumps)
    k = -1j * h - 0.5 * loss
    generator = left_right(k, eye) + left_right(eye, k.conj().T)
    for L in jumps:
        generator += left_right(L, L.conj().T)

    # Fix the homogeneous scale with a unit-trace row. Check the original
    # full master equation below, including the row removed from this solve.
    generator[0, :] = i == j
    rhs = np.zeros(i.size, dtype=complex)
    rhs[0] = 1
    rho = np.zeros((d, d), dtype=complex)
    rho[i, j] = np.linalg.solve(generator, rhs)

    # Independent full-matrix residual. No projection or positivity clipping.
    residual = -1j * (h @ rho - rho @ h)
    for L in jumps:
        A = L.conj().T @ L
        residual += L @ rho @ L.conj().T - (A @ rho + rho @ A) / 2
    herm = np.linalg.norm(rho - rho.conj().T)
    trace_err = abs(np.trace(rho) - 1)
    lowest = np.linalg.eigvalsh((rho + rho.conj().T) / 2)[0]
    residual_norm = np.linalg.norm(residual)
    n = np.trace(photon @ rho).real
    spin_pop = np.trace(excited @ rho).real / 2
    tail = np.trace(rho[-4:, -4:]).real
    flux = KAPPA * n
    balance = abs(2 * (pump * (1 - spin_pop) - GAMMA * spin_pop) - flux)
    check(max(herm, trace_err, residual_norm, balance) < 1e-10, "Bad stationary state")
    check(lowest > -1e-10, "Density matrix positivity failure")
    check(-1e-10 <= n <= nmax + 1e-10, "Photon expectation out of range")
    return dict(nmax=nmax, dimension=d, g_rad_us=g, pump_per_us=pump,
                gamma_per_us=GAMMA, kappa_per_us=KAPPA,
                photons=n, excited_per_spin=spin_pop, flux_per_us=flux,
                top_fock_probability=tail, trace_error=trace_err,
                hermiticity_fro=herm, min_eigenvalue=lowest,
                residual_fro_per_us=residual_norm, balance_error_per_us=balance)


def main():
    rows = []
    for label, pump, g in [
        ("no_pump", 0., G), ("uncoupled", PUMP, 0.),
        ("weak_pump", 0.05, G), ("reference", PUMP, G),
        ("strong_pump", 2.0, G),
    ]:
        previous = None
        for cutoff in (4, 8, 12):
            sample = solve(cutoff, pump, g)
            n = sample["photons"]
            inc = abs(n - previous) if previous is not None else None
            rows.append(dict(case=label, **sample, photon_change=inc))
            previous = n
        check(inc < 1e-7, label + " needs a larger photon cutoff")
        check(abs(sample["top_fock_probability"]) < 1e-9, label + " Fock tail too large")
        if pump == 0 or g == 0:
            check(abs(n) < 1e-10, "Nonempty control cavity")
            check(abs(sample["excited_per_spin"] - pump / (pump + GAMMA)) < 1e-10,
                  "Control spin population mismatch")
        else:
            check(n > 0, "No photons from pumped spins")
        print(f"{label:12s} <n>={n:.9f}   |n12-n8|={inc:.3e}")
    with Path(__file__).with_name("results.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()
