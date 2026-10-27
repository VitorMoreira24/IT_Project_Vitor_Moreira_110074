import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getUserId, getUserType } from '../../../api/auth';
import { USER_TYPES } from '../../../api/config';
import {
  createInventoryItem,
  deleteInventoryItem,
  fetchActiveRentals,
  fetchInventoryItems,
  fileToBase64,
  submitRentalRequest,
  updateInventoryItem,
} from '../../../api/inventory';
import InventoryCard from '../../../components/inventory/InventoryCard';
import GuardianRentedPanel from '../../../components/inventory/GuardianRentedPanel';
import InventoryDetailModal from '../../../components/inventory/InventoryDetailModal';
import { isEscolaItem, isVisibleInGeneralCatalog } from '../../../components/inventory/inventoryHelpers';
import Modal, { ModalCloseButton } from '../../../components/ui/Modal';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { useNotification } from '../../../context/NotificationContext';

const EMPTY_FORM = {
  descricao: '',
  tamanho: '',
  categoria: 'Figurino',
  estado: 'Usado',
  precoAluguer: '',
  telefone: '',
  imagemFile: null,
};

export default function GuardianInventory() {
  const { user } = useAuth();
  const userId = getUserId(user);
  const userType = getUserType(user);
  const { notify } = useNotification();

  const [items, setItems] = useState([]);
  const [rentedArtefactoIds, setRentedArtefactoIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const isGuardian = userType === USER_TYPES.GUARDIAN;
  const [tab, setTab] = useState('todos');
  const [filterCategory, setFilterCategory] = useState('todos');
  const [filterOrigin, setFilterOrigin] = useState('todos');
  const [filterPriceMin, setFilterPriceMin] = useState('');
  const [filterPriceMax, setFilterPriceMax] = useState('');

  const [itemModal, setItemModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [deleteId, setDeleteId] = useState(null);
  const [contactItem, setContactItem] = useState(null);
  const [rentItem, setRentItem] = useState(null);
  const [rentDates, setRentDates] = useState({ inicio: '', fim: '', observacoes: '' });
  const [successModal, setSuccessModal] = useState(false);
  const [professorBlock, setProfessorBlock] = useState(false);
  const [detailItem, setDetailItem] = useState(null);

  const rentMaxFim = useMemo(() => {
    if (!rentDates.inicio) return undefined;
    const max = new Date(rentDates.inicio);
    max.setFullYear(max.getFullYear() + 1);
    return max.toISOString().split('T')[0];
  }, [rentDates.inicio]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const [data, activeRentals] = await Promise.all([
        fetchInventoryItems(),
        fetchActiveRentals().catch(() => []),
      ]);
      setItems(data);
      setRentedArtefactoIds(
        new Set(activeRentals.map((r) => r.idArtefacto).filter((id) => id != null)),
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (!isGuardian && tab === 'alugados') setTab('todos');
  }, [isGuardian, tab]);

  const marketplaceItems = useMemo(() => {
    const minP = parseFloat(filterPriceMin) || 0;
    const maxP = parseFloat(filterPriceMax) || 999999;
    return items.filter((i) => {
      const isEscola = isEscolaItem(i);
      if (!isVisibleInGeneralCatalog(i, rentedArtefactoIds)) return false;
      if (filterCategory !== 'todos' && i.categoria !== filterCategory) return false;
      if (i.precoAluguer < minP || i.precoAluguer > maxP) return false;
      if (filterOrigin === 'escola' && !isEscola) return false;
      if (filterOrigin === 'comunidade' && isEscola) return false;
      if (filterOrigin === 'gratis' && i.precoAluguer > 0) return false;
      return true;
    });
  }, [items, rentedArtefactoIds, filterCategory, filterOrigin, filterPriceMin, filterPriceMax]);

  const myItems = useMemo(
    () => items.filter((i) => i.idEncEducacao === userId || i.idDocente === userId || i.idDirecao === userId),
    [items, userId],
  );

  const openNewItem = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setItemModal(true);
  };

  const openEditItem = (item) => {
    setEditId(item.id);
    setForm({
      descricao: item.descricao,
      tamanho: item.tamanho,
      categoria: item.categoria,
      estado: item.estado,
      precoAluguer: String(item.precoAluguer),
      telefone: item.telefone || '',
      imagemFile: null,
    });
    setItemModal(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!userId) {
      await notify({ title: 'Session expired', message: 'Your session has expired.', variant: 'error' });
      return;
    }
    if (form.telefone.length !== 9) {
      await notify({ title: 'Warning', message: 'The phone number must have 9 digits.', variant: 'warning' });
      return;
    }

    let imgBase64 = '';
    if (form.imagemFile) {
      if (form.imagemFile.size > 2000000) {
        await notify({
          title: 'Warning',
          message: 'Image too large (max 2MB).',
          variant: 'warning',
        });
        return;
      }
      imgBase64 = await fileToBase64(form.imagemFile);
    } else if (!editId) {
      await notify({
        title: 'Warning',
        message: 'The photo is required for a new listing.',
        variant: 'warning',
      });
      return;
    }

    const payload = {
      descricao: form.descricao,
      tamanho: form.tamanho,
      categoria: form.categoria,
      estado: form.estado,
      precoAluguer: parseFloat(form.precoAluguer) || 0,
      disponibilidade: 'Disponível',
      telefone: form.telefone,
      idDocente: userType === USER_TYPES.TEACHER ? userId : null,
      idEncEducacao: userType === USER_TYPES.GUARDIAN ? userId : null,
      idDirecao: userType === USER_TYPES.ADMIN ? userId : null,
    };
    if (imgBase64) payload.imagem = imgBase64;

    try {
      if (editId) await updateInventoryItem(editId, payload);
      else await createInventoryItem(payload);
      await notify({
        title: 'Success',
        message: editId ? 'Listing updated!' : 'Listing published!',
        variant: 'success',
      });
      setItemModal(false);
      loadItems();
    } catch (err) {
      await notify({ title: 'Error', message: `Error: ${err.message}`, variant: 'error' });
    }
  };

  const handleToggle = async (item, checked) => {
    try {
      await updateInventoryItem(item.id, {
        ...item,
        disponibilidade: checked ? 'Disponível' : 'Indisponível',
      });
      loadItems();
    } catch {
      await notify({ title: 'Error', message: 'Error updating status.', variant: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteInventoryItem(deleteId);
      setDeleteId(null);
      loadItems();
    } catch {
      await notify({ title: 'Error', message: 'Error deleting item.', variant: 'error' });
    }
  };

  const handleRequest = (item) => {
    if (userType === USER_TYPES.TEACHER) {
      setProfessorBlock(true);
      return;
    }
    setRentItem(item);
    setRentDates({ inicio: '', fim: '', observacoes: '' });
  };

  const submitRentRequest = async (e) => {
    e.preventDefault();
    if (!rentDates.inicio || !rentDates.fim) {
      await notify({
        title: 'Warning',
        message: 'Please fill in the start and end dates.',
        variant: 'warning',
      });
      return;
    }
    if (!rentItem || !userId) return;
    try {
      await submitRentalRequest({
        dataInicio: `${rentDates.inicio}T00:00:00`,
        dataFim: `${rentDates.fim}T23:59:59`,
        valor: rentItem.precoAluguer,
        idArtefacto: rentItem.id,
        idEncEducacao: userId,
      });
      setRentItem(null);
      setSuccessModal(true);
      if (isGuardian) setTab('alugados');
      loadItems();
    } catch (err) {
      await notify({ title: 'Error', message: err.message || 'Error submitting request.', variant: 'error' });
    }
  };

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 20,
  };

  return (
    <section className="section-view active">
      <LoadingOverlay visible={loading} />
      <div className="card">
        <h2>Marketplace and Inventory</h2>
        <p style={{ color: '#666', marginBottom: 20 }}>
          Request items from the school or share your own with the community.
        </p>

        <div style={{ display: 'flex', gap: 15, marginBottom: 25, borderBottom: '2px solid #f1f5f9', paddingBottom: 20 }}>
          <button type="button" className={`inv-tab-btn${tab === 'todos' ? ' active' : ''}`} onClick={() => setTab('todos')}>
            View General Catalog
          </button>
          <button type="button" className={`inv-tab-btn${tab === 'meus' ? ' active' : ''}`} onClick={() => setTab('meus')}>
            My Items
          </button>
          {isGuardian && (
            <button
              type="button"
              className={`inv-tab-btn${tab === 'alugados' ? ' active' : ''}`}
              onClick={() => setTab('alugados')}
            >
              Rented Items
            </button>
          )}
        </div>

        {tab === 'todos' && (
          <>
            <div
              style={{
                background: '#f8fafc',
                padding: 20,
                borderRadius: 12,
                marginBottom: 25,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 20,
                alignItems: 'flex-end',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ flex: 1, minWidth: 150 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>CATEGORY</label>
                <select className="form-control" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ width: '100%', padding: 10, marginTop: 8 }}>
                  <option value="todos">All</option>
                  <option value="Figurino">Costumes</option>
                  <option value="Acessório">Accessories</option>
                  <option value="Cenário">Sets</option>
                </select>
              </div>
              <div style={{ flex: 1, minWidth: 150 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>ORIGIN</label>
                <select className="form-control" value={filterOrigin} onChange={(e) => setFilterOrigin(e.target.value)} style={{ width: '100%', padding: 10, marginTop: 8 }}>
                  <option value="todos">Any</option>
                  <option value="escola">School</option>
                  <option value="comunidade">Community</option>
                  <option value="gratis">Only Free</option>
                </select>
              </div>
              <div style={{ flex: 1.5, minWidth: 250 }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>PRICE INTERVAL (EUR)</label>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <input type="number" placeholder="Min." min={0} value={filterPriceMin} onChange={(e) => setFilterPriceMin(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
                  <span>-</span>
                  <input type="number" placeholder="Max." min={0} value={filterPriceMax} onChange={(e) => setFilterPriceMax(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
                </div>
              </div>
            </div>
            <div style={gridStyle}>
              {marketplaceItems.map((item) => (
                <InventoryCard
                  key={item.id}
                  item={item}
                  myId={userId}
                  isMyItems={false}
                  onEdit={openEditItem}
                  onDelete={setDeleteId}
                  onToggle={handleToggle}
                  onRequest={handleRequest}
                  onContact={setContactItem}
                  onViewDetails={setDetailItem}
                  rentedArtefactoIds={rentedArtefactoIds}
                />
              ))}
            </div>
          </>
        )}

        {isGuardian && tab === 'alugados' && <GuardianRentedPanel userId={userId} visible />}

        {tab === 'meus' && (
          <>
            <button type="button" className="btn-primary" style={{ marginBottom: 25, background: '#10b981', border: 'none', padding: '12px 24px' }} onClick={openNewItem}>
              Publish New Item
            </button>
            <div style={gridStyle}>
              {myItems.length === 0 ? (
                <p style={{ color: '#666', gridColumn: '1 / -1', textAlign: 'center', padding: 30 }}>
                  You have not published any items yet.
                </p>
              ) : (
                myItems.map((item) => (
                  <InventoryCard
                    key={item.id}
                    item={item}
                    myId={userId}
                    isMyItems
                    onEdit={openEditItem}
                    onDelete={setDeleteId}
                    onToggle={handleToggle}
                    onRequest={handleRequest}
                    onContact={setContactItem}
                    onViewDetails={setDetailItem}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>

      <InventoryDetailModal
        item={detailItem}
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        myId={userId}
        isMyItems={
          Boolean(detailItem) &&
          (detailItem.idEncEducacao === userId ||
            detailItem.idDocente === userId ||
            detailItem.idDirecao === userId)
        }
        userType={userType}
        onEdit={openEditItem}
        onDelete={setDeleteId}
        onToggle={handleToggle}
        onRequest={handleRequest}
        onContact={setContactItem}
        rentedArtefactoIds={rentedArtefactoIds}
      />

      <Modal open={itemModal} onClose={() => setItemModal(false)} maxWidth={500}>
        <ModalCloseButton onClose={() => setItemModal(false)} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>{editId ? 'Edit Item' : 'Publish Item'}</h2>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
          Fill in the item details for the Marketplace.
        </p>
        <form onSubmit={handleSaveItem}>
          <div className="form-group" style={{ marginBottom: 15 }}>
            <label>Name of the Item *</label>
            <input type="text" required value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} style={{ width: '100%', padding: 10 }} />
          </div>
          <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Category *</label>
              <select required value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} style={{ width: '100%', padding: 10 }}>
                <option value="Figurino">Costume</option>
                <option value="Acessório">Accessory</option>
                <option value="Cenário">Set</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Condition *</label>
              <select required value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })} style={{ width: '100%', padding: 10 }}>
                <option value="Novo">New</option>
                <option value="Como Novo">Like new</option>
                <option value="Bom Estado">Good condition</option>
                <option value="Usado">Used</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Size *</label>
              <input type="text" required value={form.tamanho} onChange={(e) => setForm({ ...form, tamanho: e.target.value })} style={{ width: '100%', padding: 10 }} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Price (EUR) *</label>
              <input type="number" step="0.01" min={0} required value={form.precoAluguer} onChange={(e) => setForm({ ...form, precoAluguer: e.target.value })} style={{ width: '100%', padding: 10 }} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 15 }}>
            <label>Phone *</label>
            <input type="text" maxLength={9} required value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value.replace(/\D/g, '') })} style={{ width: '100%', padding: 10 }} />
          </div>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label>Photo {editId ? '' : '*'}</label>
            <input type="file" accept="image/*" required={!editId} onChange={(e) => setForm({ ...form, imagemFile: e.target.files?.[0] || null })} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-primary" style={{ width: '40%', background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }} onClick={() => setItemModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ width: '60%' }}>Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} maxWidth={400}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 10 }}>🗑️</div>
          <h2 style={{ color: '#ef4444', marginTop: 0 }}>Delete Item?</h2>
          <p style={{ color: '#666', marginBottom: 25 }}>
            Are you sure you want to delete this item? This action cannot be undone and it will be removed from the general catalog.
          </p>
          <div style={{ display: 'flex', gap: 15, justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: 1, background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }}
              onClick={() => setDeleteId(null)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" style={{ flex: 1, background: '#ef4444', border: 'none' }} onClick={handleDelete}>
              Yes, Delete
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(contactItem)} onClose={() => setContactItem(null)} maxWidth={400}>
        <ModalCloseButton onClose={() => setContactItem(null)} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>💬</div>
          <h2 style={{ marginTop: 0, color: '#10b981' }}>Contact Seller</h2>
          <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
            Like the item <strong style={{ color: '#10b981' }}>{contactItem?.descricao}</strong>?
            Contact the seller directly to negotiate the deal.
          </p>
          <div
            style={{
              background: '#f8fafc',
              padding: 25,
              borderRadius: 12,
              marginBottom: 20,
              border: '1px solid #e2e8f0',
            }}
          >
            <p style={{ margin: '0 0 5px', fontSize: '0.85rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>
              Direct Phone Number
            </p>
            <h3 style={{ margin: 0, color: 'var(--secondary)', letterSpacing: 2, fontSize: '1.8rem' }}>
              {contactItem?.telefone && contactItem.telefone !== 'null' ? contactItem.telefone : '---'}
            </h3>
          </div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 20, lineHeight: 1.4 }}>
            A Ent&apos;Artes does not mediate payments nor is it responsible for transactions between
            individuals on the marketplace.
          </p>
          {contactItem?.telefone && contactItem.telefone !== 'null' && (
            <a
              className="btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                background: '#25d366',
                border: 'none',
                textDecoration: 'none',
                padding: 12,
                marginBottom: 10,
              }}
              href={`https://wa.me/351${String(contactItem.telefone).replace(/\D/g, '')}?text=${encodeURIComponent(`Ola! Vi o anuncio "${contactItem.descricao}" na plataforma Ent'Artes.`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Send WhatsApp Message
            </a>
          )}
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }}
            onClick={() => setContactItem(null)}
          >
            Close
          </button>
        </div>
      </Modal>

      <Modal open={Boolean(rentItem)} onClose={() => setRentItem(null)} maxWidth={450}>
        <ModalCloseButton onClose={() => setRentItem(null)} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>🏫</div>
          <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>Request Item</h2>
          <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
            Request rental of the item <strong style={{ color: 'var(--primary)' }}>{rentItem?.descricao}</strong>{' '}
            from the school. The administration will review the request; payment is made in person at the office.
            <br />
            <br />
            <strong>
              Reference Price:{' '}
              <span style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>
                {parseFloat(rentItem?.precoAluguer || 0).toFixed(2)}€
              </span>
            </strong>
          </p>
        </div>
        <form onSubmit={submitRentRequest}>
          <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 5, fontWeight: 'bold', color: 'var(--secondary)', fontSize: '0.85rem' }}>
                Start Date *
              </label>
              <input
                type="date"
                required
                value={rentDates.inicio}
                onChange={(e) => {
                  const inicio = e.target.value;
                  let fim = rentDates.fim;
                  if (inicio) {
                    const max = new Date(inicio);
                    max.setFullYear(max.getFullYear() + 1);
                    const maxStr = max.toISOString().split('T')[0];
                    if (!fim || fim < inicio || fim > maxStr) fim = '';
                  }
                  setRentDates((d) => ({ ...d, inicio, fim }));
                }}
                style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ccc' }}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 5, fontWeight: 'bold', color: 'var(--secondary)', fontSize: '0.85rem' }}>
                End Date *
              </label>
              <input
                type="date"
                required
                min={rentDates.inicio}
                max={rentMaxFim}
                value={rentDates.fim}
                onChange={(e) => setRentDates((d) => ({ ...d, fim: e.target.value }))}
                style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ccc' }}
              />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 25 }}>
            <label style={{ display: 'block', marginBottom: 5, fontWeight: 'bold', color: 'var(--secondary)' }}>
              Observations (optional)
            </label>
            <textarea
              rows={3}
              placeholder="Any additional notes?"
              value={rentDates.observacoes}
              onChange={(e) => setRentDates((d) => ({ ...d, observacoes: e.target.value }))}
              style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #ccc', resize: 'none' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: 1, background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }}
              onClick={() => setRentItem(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ flex: 2, padding: 12 }}>
              Submit Request
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={successModal} onClose={() => setSuccessModal(false)} maxWidth={400}>
        <div style={{ textAlign: 'center', padding: 10 }}>
          <div
            style={{
              width: 80,
              height: 80,
              background: '#dcfce7',
              color: '#22c55e',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              fontSize: '2.5rem',
            }}
          >
            ✓
          </div>
          <h2 style={{ color: '#1e293b', marginBottom: 10 }}>Request Submitted!</h2>
          <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: 30 }}>
            The rental request has been sent to the administration for approval.
            <br />
            Check the <strong>Rented</strong> tab to track the status. Payment is made at the
            secretary after approval.
          </p>
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: 12, background: '#10b981', border: 'none' }}
            onClick={() => setSuccessModal(false)}
          >
            I understand
          </button>
        </div>
      </Modal>

      <Modal open={professorBlock} onClose={() => setProfessorBlock(false)} maxWidth={400}>
        <div style={{ textAlign: 'center', padding: 10 }}>
          <div
            style={{
              width: 80,
              height: 80,
              background: '#fee2e2',
              color: '#ef4444',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              fontSize: '2.5rem',
            }}
          >
            ⚠️
          </div>
          <h2 style={{ color: '#1e293b', marginBottom: 10 }}>Action Not Allowed</h2>
          <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: 30 }}>
            At this moment, school part requests must be made exclusively by a{' '}
            <strong>school administrator</strong>.
            <br />
            <br />Your teacher account does not have permission to perform this rental.
          </p>
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: 12, background: '#ef4444', border: 'none', fontWeight: 'bold' }}
            onClick={() => setProfessorBlock(false)}
          >
            I understand
          </button>
        </div>
      </Modal>
    </section>
  );
}
