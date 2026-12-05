
function Product() {
  const { slug } = useParams();
  const nav = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => api.get(`/products/${slug}`).then(r => r.data.product)
  });

  const [variant, setVariant] = useState("");
  const [chosenColor, setChosenColor] = useState("");
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState("");

  const { user, setCartCount } = useStore();
  const qc = useQueryClient();

  const updateCartCount = async () => {
    await qc.invalidateQueries({ queryKey: ["cart"] });

    try {
      const r = await api.get("/cart");
      setCartCount(
        r.data.cart.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        )
      );
    } catch {}
  };

  const add = useMutation({
    mutationFn: () =>
      api.post("/cart/items", {
        variantId: variant,
        quantity: qty
      }),

    onSuccess: async () => {
      setNotice("Added to your bag.");
      await updateCartCount();
    },

    onError: e =>
      setNotice(
        e.response?.data?.error?.message ||
        "Please try again."
      )
  });

  const buy = useMutation({
    mutationFn: () =>
      api.post("/cart/items", {
        variantId: variant,
        quantity: qty
      }),

    onSuccess: async () => {
      await updateCartCount();
      nav("/checkout");
    },

    onError: e =>
      setNotice(
        e.response?.data?.error?.message ||
        "Could not continue to checkout. Please try again."
      )
  });

  if (isLoading) {
    return <Shell><div className="loading">Loading piece…</div></Shell>;
  }

  if (!data) {
    return <Shell><div className="empty">This piece could not be found.</div></Shell>;
  }

  const selected = data.variants.find(v => v.id === variant);

  const availableColors = [
    ...new Set(data.variants.map(v => v.color))
  ];

  const selectedColor =
    chosenColor || selected?.color || availableColors[0];

  const gallery = [data.imageUrl || imgFallback];

  const currentImage =
    gallery[Math.min(galleryIndex, gallery.length - 1)] ||
    data.imageUrl ||
    imgFallback;

  const validatePurchase = () => {
    if (!variant) {
      setNotice("Please choose a size or option first.");
      return false;
    }

    if (!selected || selected.stock < qty) {
      setNotice("Sorry, the selected quantity is not available.");
      return false;
    }

    if (!user) {
      sessionStorage.setItem("luxora_return_to", "/checkout");
      nav("/login");
      return false;
    }

    return true;
  };

  const handleAdd = () => {
    if (validatePurchase()) {
      add.mutate();
    }
  };

  const handleBuyNow = () => {
    if (validatePurchase()) {
      buy.mutate();
    }
  };

  const purchasePending = add.isPending || buy.isPending;

  return (
    <Shell>
      <main className="product-detail">

        <div className="detail-gallery">
          <div className="detail-image">
            <img
              src={currentImage}
              alt={`${data.name} view ${galleryIndex + 1}`}
              onError={e => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = imgFallback;
              }}
            />

            <span className="image-tag">
              VIEW {String(galleryIndex + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
            </span>

            {gallery.length > 1 && (
              <>
                <button
                  className="gallery-arrow gallery-prev"
                  aria-label="Previous product image"
                  onClick={() =>
                    setGalleryIndex(i =>
                      (i - 1 + gallery.length) % gallery.length
                    )
                  }
                >
                  <ChevronLeft />
                </button>

                <button
                  className="gallery-arrow gallery-next"
                  aria-label="Next product image"
                  onClick={() =>
                    setGalleryIndex(i => (i + 1) % gallery.length)
                  }
                >
                  <ChevronRight />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="gallery-thumbnails">
              {gallery.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  className={galleryIndex === i ? "active" : ""}
                  onClick={() => setGalleryIndex(i)}
                  aria-label={`View product image ${i + 1}`}
                >
                  <img src={url} alt={`${data.name} thumbnail ${i + 1}`} />
                </button>
              ))}
            </div>
          )}

          <p className="gallery-hint">
            Product image · Additional same-product angles will appear here when product photos are added
          </p>
        </div>

        <div className="detail-info">

          <span className="eyebrow">
            {data.category.name.toUpperCase()} / NEW SEASON
          </span>

          <h1>{data.name}</h1>

          <div className="detail-rating">
            <span className="rating-stars">★★★★★</span>
            <b>{Number(data.rating || 4.7).toFixed(1)}</b>
            <span>
              ({data.reviewCount || 0} sample reviews · demo rating)
            </span>
          </div>

          <div className="detail-price">
            {money(data.pricePaise)}
            {data.compareAtPaise && <del>{money(data.compareAtPaise)}</del>}
          </div>

          <p className="detail-desc">{data.description}</p>

          <div className="detail-rule" />

          <div className="product-option-group">
            <label className="field-label">AVAILABLE COLOURS</label>

            <div className="colour-swatches">
              {availableColors.map(c => (
                <button
                  type="button"
                  key={c}
                  className={
                    selectedColor === c
                      ? "colour-swatch active"
                      : "colour-swatch"
                  }
                  onClick={() => {
                    setChosenColor(c);
                    setVariant("");
                    setNotice("");
                  }}
                  title={c}
                >
                  <span
                    className={`swatch-dot swatch-${c.toLowerCase().replace(/[^a-z]/g, "")}`}
                  />
                  <small>{c}</small>
                </button>
              ))}
            </div>
          </div>

          <label className="field-label">SELECT SIZE / OPTION</label>

          <div className="variant-list">
            {data.variants
              ?.filter(v => v.color === selectedColor)
              .map(v => (
                <button
                  type="button"
                  key={v.id}
                  disabled={v.stock === 0}
                  aria-pressed={variant === v.id}
                  onClick={() => {
                    setVariant(v.id);
                    setChosenColor(v.color);
                    setNotice("");
                  }}
                  className={variant === v.id ? "variant selected" : "variant"}
                >
                  <span>{v.size}</span>
                  <small>
                    {v.stock === 0
                      ? "Sold out"
                      : v.stock <= 3
                        ? `Only ${v.stock} left`
                        : "In stock"}
                  </small>
                </button>
              ))}
          </div>

          <div className="detail-row">
            <label className="field-label">QUANTITY</label>

            <div className="quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))}>
                <Minus size={14} />
              </button>

              <span>{qty}</span>

              <button onClick={() => setQty(Math.min(10, qty + 1))}>
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="selection-summary">
            {selected
              ? `Selected: ${selected.size} · ${selected.color}`
              : "Choose your size / option to continue"}
          </div>

          <div className="purchase-actions">

            <button
              className="button button-dark full"
              disabled={purchasePending || !selected || selected.stock < qty}
              onClick={handleAdd}
            >
              {add.isPending ? "Adding…" : "Add to bag"}
              <ShoppingBag size={16} />
            </button>

            <button
              className="button button-buy full"
              disabled={purchasePending || !selected || selected.stock < qty}
              onClick={handleBuyNow}
            >
              {buy.isPending
                ? "Taking you to checkout…"
                : "Buy now"}
              <ArrowRight size={16} />
            </button>

          </div>

          {notice && (
            <p className="notice" role="status">
              {notice}{" "}
              {!user && notice.includes("sign in") && (
                <Link to="/login" className="notice-link">
                  Sign in / Create account <ArrowRight size={13} />
                </Link>
              )}
            </p>
          )}

          <div className="product-specs">
            <h3>Product details</h3>

            <div>
              <span>Fabric</span>
              <b>{data.fabric || "Premium blended fabric"}</b>
            </div>

            <div>
              <span>Care</span>
              <b>
                {data.careInstructions || "Follow the garment care label."}
              </b>
            </div>

            <div>
              <span>Availability</span>
              <b>
                {data.variants.filter(v => v.stock > 0).length} options currently in stock
              </b>
            </div>
          </div>

          <div className="detail-perks">
            <p><Check size={15} /> Complimentary shipping over ₹4,999</p>
            <p><Check size={15} /> Thoughtfully packed, always</p>
            <p><Check size={15} /> Easy returns within 7 days</p>
          </div>

        </div>
      </main>
    </Shell>
  );
}
export default App;