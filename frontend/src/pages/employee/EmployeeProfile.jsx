import { useEffect, useState } from "react";
import "./EmployeeDashboard.css";
import "./EmployeeProfile.css";
import EmployeeSidebar from "../../components/EmployeeSidebar";
import { getMyProfile, updateMyProfile } from "../../api/employeeApi.js";
import { getUser, saveUser } from "../../utils/session.js";
import { validatePhone } from "../../utils/validators.js";

const Icon = ({ children, size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const ICamera = () => (
  <Icon>
    <path d="M4 7h4l2-2h4l2 2h4v12H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
);

const IEye = () => (
  <Icon size={16}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

const IEyeOff = () => (
  <Icon size={16}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.4-1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Icon>
);

export default function EmployeeProfile({
  displayName = "Employé",
  unreadCount = 0,
  onNavigate,
  onLogout,
  roleLabel = "Espace employé",
}) {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getMyProfile()
      .then((u) => {
        if (cancelled) return;
        setProfile(u);
        setForm({
          full_name: u.full_name || "",
          email: u.email || "",
          phone: u.employee?.phone || "",
          password: "",
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Erreur lors du chargement du profil.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!photoFile) return undefined;
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPhotoPreview("");
    };
  }, [photoFile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const phoneError = validatePhone(form.phone);
    if (phoneError) {
      setError(phoneError);
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("full_name", form.full_name.trim());
      fd.append("email", form.email.trim());
      fd.append("phone", form.phone.trim());
      if (form.password) fd.append("password", form.password);
      if (photoFile) fd.append("photo", photoFile);
      else if (removePhoto) fd.append("remove_photo", "true");

      const updated = await updateMyProfile(fd);
      setProfile(updated);
      setForm((f) => ({ ...f, password: "" }));
      setPhotoFile(null);
      setRemovePhoto(false);

      const current = getUser();
      if (current) {
        saveUser({
          ...current,
          nom: updated.full_name,
          email: updated.email,
        });
      }
      setNotice("Profil mis à jour avec succès.");
    } catch (err) {
      setError(err.message || "Impossible de mettre à jour le profil.");
    } finally {
      setSaving(false);
    }
  };

  const savedPhotoUrl = !removePhoto ? profile?.employee?.profile_picture : null;
  const activePhotoUrl = (photoFile && photoPreview) || savedPhotoUrl;
  const shownName = form.full_name.trim() || displayName;
  const initial = shownName.charAt(0).toUpperCase() || "E";
  const statusLabel =
    profile?.status === "en congé"
      ? "En congé"
      : profile?.status === "inactive"
        ? "Inactif"
        : "Actif";

  return (
    <div className="gd-page">
      <div className="gd-bg" aria-hidden="true">
        <span className="tv" />
        <span className="table" />
      </div>

      <div className="gd-stage">
        <EmployeeSidebar
          displayName={shownName}
          roleLabel={roleLabel}
          active="settings"
          badge={unreadCount}
          onNavigate={onNavigate}
          onLogout={onLogout}
        />

        <main className="gd-main ep-main">
          <header className="gd-top">
            <div className="gd-hello">
              <h1>Mon profil</h1>
              <p>Paramètres du compte et photo</p>
            </div>
            <div className="gd-tools">
              <span className="gd-me" title={shownName}>
                {initial}
              </span>
            </div>
          </header>

          {loading ? (
            <section className="gd-tile ep-card">
              <p className="gd-empty">Chargement du profil…</p>
            </section>
          ) : (
            <section className="gd-tile ep-card">
              <div className="gd-tile-head">
                <span>Informations personnelles</span>
                <i className="gd-grip" />
              </div>

              {error && (
                <p role="alert" className="ep-alert">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="ep-alert ok">
                  {notice}
                </p>
              )}

              <form onSubmit={handleSubmit} className="ep-form">
                <div className="ep-photo-row">
                  {activePhotoUrl ? (
                    <img
                      src={activePhotoUrl}
                      alt={shownName}
                      className="ep-avatar-img"
                    />
                  ) : (
                    <span className="gd-ws-av ep-avatar-fallback">
                      {initial}
                    </span>
                  )}

                  <div className="ep-photo-controls">
                    <div className="ep-photo-btns">
                      <label className="ep-upload-btn">
                        <ICamera />
                        <span>Choisir une photo</span>
                        <input
                          className="ep-file-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          aria-label="Photo de profil"
                          onChange={(e) => {
                            setPhotoFile(e.target.files?.[0] || null);
                            setRemovePhoto(false);
                          }}
                        />
                      </label>

                      {(savedPhotoUrl || photoFile) && (
                        <button
                          type="button"
                          className="ep-remove-btn"
                          onClick={() => {
                            setPhotoFile(null);
                            setRemovePhoto(true);
                          }}
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                    <span className="ep-photo-hint">
                      {photoFile
                        ? photoFile.name
                        : "Formats JPG, PNG ou WebP · 2 Mo max"}
                    </span>
                  </div>
                </div>

                <div className="ep-fields">
                  <label className="ep-field">
                    <span>Nom complet</span>
                    <input
                      required
                      value={form.full_name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, full_name: e.target.value }))
                      }
                    />
                  </label>

                  <label className="ep-field">
                    <span>E-mail professionnel</span>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, email: e.target.value }))
                      }
                    />
                  </label>

                  <label className="ep-field">
                    <span>Téléphone</span>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, phone: e.target.value }))
                      }
                      placeholder="Ex: 20111223"
                    />
                  </label>

                  <label className="ep-field">
                    <span>Nouveau mot de passe (optionnel)</span>
                    <div className="ep-input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        minLength={8}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, password: e.target.value }))
                        }
                        placeholder="8+ caractères (laisser vide sinon)"
                      />
                      <button
                        type="button"
                        className="ep-eye"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                        }
                      >
                        {showPassword ? <IEyeOff /> : <IEye />}
                      </button>
                    </div>
                  </label>
                </div>

                <div className="ep-actions">
                  <button
                    type="submit"
                    className="gd-cta ep-submit"
                    disabled={saving}
                  >
                    {saving ? "Enregistrement…" : "Enregistrer les modifications"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>

        {/* ============ CARTES FLOTTANTES À DROITE ============ */}
        <aside className="gd-right">
          <section className="gd-card blue">
            <div className="gd-tile-head">
              <span>Aperçu du compte</span>
              <i className="gd-grip" />
            </div>
            <div className="ep-preview-head">
              {activePhotoUrl ? (
                <img
                  src={activePhotoUrl}
                  alt={shownName}
                  className="ep-avatar-img"
                />
              ) : (
                <span className="gd-ws-av ep-avatar-fallback">{initial}</span>
              )}
              <div>
                <b>{shownName}</b>
                <small>{form.email || "—"}</small>
              </div>
            </div>
            <div className="ep-preview-tags">
              <span className="gd-chip light">{roleLabel}</span>
              <span className="gd-chip light">{statusLabel}</span>
            </div>
          </section>

          <section className="gd-card grow">
            <div className="gd-tile-head">
              <span>Détails du profil</span>
              <i className="gd-grip" />
            </div>
            <ul className="ep-summary">
              <li>
                <span>Téléphone</span>
                <b>{form.phone.trim() || "Non renseigné"}</b>
              </li>
              <li>
                <span>Photo</span>
                <b>{activePhotoUrl ? "Configurée" : "Initiale par défaut"}</b>
              </li>
              <li>
                <span>Mot de passe</span>
                <b>8 caractères minimum</b>
              </li>
              <li>
                <span>Formats photo</span>
                <b>JPG, PNG, WebP (2 Mo max)</b>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <div className="gd-dock" aria-hidden="true">
        <i />
        <i className="long" />
      </div>
    </div>
  );
}
