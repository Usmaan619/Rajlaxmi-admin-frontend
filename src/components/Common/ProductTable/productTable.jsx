import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import "./productTable.css";
import { getData, postData } from "../APIs/api";

// Base64 utility
const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
  });

const AdminProductManagement = () => {
  // Constants
  const MAX_IMAGES = 4;
  const PAGE_LIMIT = 5;
  const TOAST_DURATION = 3000;

  // Initial form state
  const initialForm = useMemo(
    () => ({
      product_name: "",
      product_description: "",
      product_category: "",
      product_weight: "1kg",
      product_price: "",
      purchase_price: "",
      product_tax: 0,
      product_final_price: 0,
      product_stock: 0,
      status: true,
      images: [],
    }),
    []
  );

  // State
  const [form, setForm] = useState(initialForm);
  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [editId, setEditId] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);

  // Effects
  useEffect(() => {
    fetchProducts();
  }, []);

  // Auto recalculate final price
  useEffect(() => {
    const price = Number(form.product_price) || 0;
    const tax = Number(form.product_tax) || 0;
    setForm((prev) => ({
      ...prev,
      product_final_price: price + tax,
    }));
  }, [form.product_price, form.product_tax]);

  // Auto-hide notifications
  useEffect(() => {
    if (toast || error) {
      const timer = setTimeout(() => {
        setToast("");
        setError("");
      }, TOAST_DURATION);
      return () => clearTimeout(timer);
    }
  }, [toast, error]);

  // Filter products when search or category changes
  useEffect(() => {
    let filtered = [...allProducts];

    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.product_name?.toLowerCase().includes(search.toLowerCase()) ||
          p.product_category?.toLowerCase().includes(search.toLowerCase()) ||
          p.product_description?.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter(
        (p) =>
          p.product_category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    setFilteredProducts(filtered);
    setPage(1); // Reset to first page
  }, [search, selectedCategory, allProducts]);

  // API Functions
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getData("/getAllProductRajlaxmi");
      setAllProducts(res.data || []);
      setFilteredProducts(res.data || []);
    } catch {
      setError("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProductsByCategory = useCallback(async (category) => {
    try {
      setLoading(true);
      const res = await getData(`/getProductsByCategory/${category}`);
      setAllProducts(res.data || []);
      setFilteredProducts(res.data || []);
    } catch {
      setError("Failed to load category products");
    } finally {
      setLoading(false);
    }
  }, []);

  const searchProducts = useCallback(async (searchTerm) => {
    try {
      setLoading(true);
      const res = await getData(`/searchProducts?q=${searchTerm}`);
      setAllProducts(res.data || []);
      setFilteredProducts(res.data || []);
    } catch {
      setError("Search failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLowStockProducts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getData("/getLowStockProducts");
      setAllProducts(res.data || []);
      setFilteredProducts(res.data || []);
      setToast("Showing low stock products");
    } catch {
      setError("Failed to load low stock products");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchFeedback = useCallback(async (productId) => {
    try {
      const res = await axios.get(`/api/feedback/${productId}`);
      setFeedbacks(res.data || []);
    } catch {
      setFeedbacks([]);
    }
  }, []);

  // Form Handlers
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }, []);

  const handleImages = useCallback(
    async (e) => {
      const files = Array.from(e.target.files);
      if (files.length + form.images.length > MAX_IMAGES) {
        setError(`Maximum ${MAX_IMAGES} images allowed`);
        return;
      }

      try {
        const base64Images = await Promise.all(
          files.map((file) => fileToBase64(file))
        );
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...base64Images],
        }));
      } catch {
        setError("Failed to process images");
      }
    },
    [form.images.length]
  );

  const removeImage = useCallback((index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  }, []);

  const resetForm = useCallback(() => {
    setForm(initialForm);
    setEditId(null);
    setSelectedProductId(null);
    setFeedbacks([]);
  }, [initialForm]);

  // CRUD Operations
  const submitForm = useCallback(
    async (e) => {
      e.preventDefault();
      if (!form.product_name || !form.product_category || !form.product_price) {
        setError("Please fill required fields");
        return;
      }

      try {
        setLoading(true);
        const payload = {
          product_name: form.product_name,
          product_description: form.product_description || null,
          product_category: form.product_category,
          product_weight: form.product_weight,
          product_price: Number(form.product_price),
          purchase_price: Number(form.purchase_price) || 0,
          product_tax: Number(form.product_tax) || 0,
          product_final_price: Number(form.product_final_price),
          product_stock: Number(form.product_stock) || 0,
          status: form.status ? 1 : 0,
          product_image_1: form.images[0] || null,
          product_image_2: form.images[1] || null,
          product_image_3: form.images[2] || null,
          product_image_4: form.images[3] || null,
        };

        if (editId) {
          await postData("/updateProductById", {
            ...payload,
            product_id: editId,
          });
          setToast("Product updated successfully ✅");
        } else {
          await postData("/createProductRajlaxmi", payload);
          setToast("Product created successfully ✅");
        }

        resetForm();
        fetchProducts(); // Refresh full list
      } catch (err) {
        setError(err.response?.data?.message || "Operation failed");
      } finally {
        setLoading(false);
      }
    },
    [form, editId, fetchProducts, resetForm]
  );

  const editProduct = useCallback(
    (product) => {
      setEditId(product.product_id);
      setForm({
        product_name: product.product_name || "",
        product_description: product.product_description || "",
        product_category: product.product_category || "",
        product_weight: product.product_weight || "1kg",
        product_price: product.product_price || "",
        purchase_price: product.purchase_price || "",
        product_tax: product.product_tax || 0,
        product_final_price: product.product_final_price || 0,
        product_stock: product.product_stock || 0,
        status: product.status === 1,
        images: [], // Clear images for new uploads
      });
      setSelectedProductId(product.product_id);
      fetchFeedback(product.product_id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [fetchFeedback]
  );

  const deleteProduct = useCallback(
    async (id) => {
      console.log('id: ', id);
      if (
        !window.confirm(
          "Are you sure you want to permanently delete this product?"
        )
      ) {
        return;
      }

      try {
        await postData(`/deleteProductRajlaxmiById/${id}`);
        setToast("Product deleted successfully ✅");
        fetchProducts();
        if (selectedProductId === id) {
          setSelectedProductId(null);
          setFeedbacks([]);
        }
      } catch (err) {
        setError("Delete failed");
      }
    },
    [fetchProducts, selectedProductId]
  );

  const softDeleteProduct = useCallback(
    async (id) => {
      if (!window.confirm("Soft delete this product? (Status = Inactive)")) {
        return;
      }

      try {
        await postData(`/softDeleteProductById/${id}`);
        setToast("Product soft deleted successfully ✅");
        fetchProducts();
        if (selectedProductId === id) {
          setSelectedProductId(null);
          setFeedbacks([]);
        }
      } catch (err) {
        setError("Soft delete failed");
      }
    },
    [fetchProducts, selectedProductId]
  );

  // Pagination
  const paginatedProducts = useMemo(
    () => filteredProducts.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT),
    [filteredProducts, page]
  );

  const totalPages = useMemo(
    () => Math.ceil(filteredProducts.length / PAGE_LIMIT),
    [filteredProducts.length]
  );

  const avgRating = useMemo(
    () =>
      feedbacks.length > 0
        ? feedbacks.reduce((a, b) => a + Number(b.rating || 0), 0) /
          feedbacks.length
        : 0,
    [feedbacks]
  );

  // Category options for filter
  const categories = useMemo(() => {
    return Array.from(
      new Set(allProducts.map((p) => p.product_category).filter(Boolean))
    );
  }, [allProducts]);

  return (
    <div className="admin-product-container">
      {/* Notifications */}
      {(toast || error) && (
        <div className={`toast ${error ? "error" : ""}`}>{toast || error}</div>
      )}

      {/* Filter & Search Section */}
      <div className="filter-section">
        <div className="search-container">
          <input
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            className="search-input"
          />
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              if (e.target.value) {
                fetchProductsByCategory(e.target.value);
              } else {
                fetchProducts();
              }
            }}
            className="category-filter"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button onClick={fetchLowStockProducts} className="btn-secondary">
            Low Stock
          </button>
          <button onClick={fetchProducts} className="btn-secondary">
            All Products
          </button>
        </div>
      </div>

      {/* Product Form */}
      <form onSubmit={submitForm} className="product-form">
        <h2>{editId ? "Update Product" : "Add Product"}</h2>
        {/* Form fields - same as your original */}
        <div className="form-grid">
          <div className="form-group">
            <label>Product Name *</label>
            <input
              name="product_name"
              placeholder="Enter product name"
              value={form.product_name}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div className="form-group">
            <label>Category *</label>
            <input
              name="product_category"
              placeholder="Enter category"
              value={form.product_category}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div className="form-group">
            <label>Weight</label>
            <select
              name="product_weight"
              value={form.product_weight}
              onChange={handleChange}
              className="select"
            >
              <option value="1kg">1kg</option>
              <option value="5kg">5kg</option>
              <option value="10kg">10kg</option>
              <option value="30kg">30kg</option>
            </select>
          </div>

          <div className="form-group">
            <label>Product Price *</label>
            <input
              type="number"
              name="product_price"
              placeholder="0.00"
              value={form.product_price}
              onChange={handleChange}
              required
              className="input"
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label>Purchase Price</label>
            <input
              type="number"
              name="purchase_price"
              placeholder="0.00"
              value={form.purchase_price}
              onChange={handleChange}
              className="input"
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label>Tax (%)</label>
            <input
              type="number"
              name="product_tax"
              placeholder="0.00"
              value={form.product_tax}
              onChange={handleChange}
              className="input"
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label>Final Price</label>
            <input
              type="number"
              name="product_final_price"
              value={form.product_final_price}
              readOnly
              className="input readonly"
            />
          </div>

          <div className="form-group">
            <label>Stock Quantity</label>
            <input
              type="number"
              name="product_stock"
              placeholder="0"
              value={form.product_stock}
              onChange={handleChange}
              className="input"
              min="0"
            />
          </div>

          <div className="form-group full-width">
            <label>Description</label>
            <textarea
              name="product_description"
              placeholder="Enter product description..."
              value={form.product_description}
              onChange={handleChange}
              className="textarea"
              rows={4}
            />
          </div>

          {/* Image Upload - same as original */}
          <div className="image-upload-section">
            <label>Product Images (Max {MAX_IMAGES})</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImages}
              className="image-upload-input"
            />
            <div className="image-preview-container">
              {form.images.map((img, i) => (
                <div key={i} className="image-preview-item">
                  <img src={img} alt={`Preview ${i + 1}`} />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="image-remove-btn"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="status"
              checked={form.status}
              onChange={handleChange}
            />
            Active Status
          </label>

          <div className="form-actions">
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading
                ? "Processing..."
                : editId
                ? "Update Product"
                : "Add Product"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="btn-secondary"
              disabled={loading}
            >
              Reset Form
            </button>
          </div>
        </div>
      </form>

      {/* Products Table */}
      <div className="table-section">
        <div className="table-header">
          <div className="stats">
            Showing {paginatedProducts.length} of {filteredProducts.length}{" "}
            products
            {selectedCategory && ` in "${selectedCategory}"`}
            {search && ` | Search: "${search}"`}
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading products...</div>
        ) : paginatedProducts.length === 0 ? (
          <div className="empty-state">
            <p>No products found</p>
            {search && <p>Try adjusting your search</p>}
            {selectedCategory && <p>No products in this category</p>}
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="product-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Weight</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProducts.map((p) => (
                    <tr key={p.product_id}>
                      <td>{p.product_id}</td>
                      <td>
                        {p.product_image_1 ? (
                          <img
                            src={p.product_image_1}
                            alt={p.product_name}
                            className="table-product-image"
                          />
                        ) : (
                          "No Image"
                        )}
                      </td>
                      <td>{p.product_name}</td>
                      <td>{p.product_category}</td>
                      <td>{p.product_weight}</td>
                      <td>₹{Number(p.product_price).toFixed(2)}</td>
                      <td>
                        <span
                          className={p.product_stock <= 10 ? "low-stock" : ""}
                        >
                          {p.product_stock}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            p.status ? "active" : "inactive"
                          }`}
                        >
                          {p.status ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            onClick={() => editProduct(p)}
                            className="action-btn edit"
                            title="Edit Product"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => softDeleteProduct(p.product_id)}
                            className="action-btn soft-delete"
                            title="Soft Delete"
                          >
                            📴 Inactive
                          </button>
                          <button
                            onClick={() => deleteProduct(p.product_id)}
                            className="action-btn delete"
                            title="Permanent Delete"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="btn-secondary"
                >
                  Previous
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                  className="btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Feedback Section */}
      {selectedProductId && (
        <div className="feedback-section">
          <div className="feedback-header">
            Customer Feedback (Product ID: {selectedProductId})
            <span className="avg-rating">
              ⭐ {avgRating.toFixed(1)} Average
            </span>
          </div>
          {feedbacks.length === 0 ? (
            <div className="empty-state">No feedback available</div>
          ) : (
            <div className="feedback-list">
              {feedbacks.map((f, i) => (
                <div key={i} className="feedback-item">
                  <div className="feedback-user">
                    {f.user_name}
                    <span className="feedback-rating">
                      {"⭐".repeat(Number(f.rating) || 0)}
                    </span>
                  </div>
                  <div className="feedback-email">{f.user_email}</div>
                  <div className="feedback-text">{f.feedback}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminProductManagement;

// import React, { useEffect, useState, useCallback, useMemo } from "react";
// import axios from "axios";
// import "./productTable.css";
// import { getData, postData } from "../APIs/api";

// // Base64 utility
// const fileToBase64 = (file) =>
//   new Promise((resolve, reject) => {
//     const reader = new FileReader();
//     reader.readAsDataURL(file);
//     reader.onload = () => resolve(reader.result);
//     reader.onerror = (err) => reject(err);
//   });

// const AdminProductManagement = () => {
//   // Constants
//   const MAX_IMAGES = 4;
//   const PAGE_LIMIT = 5;
//   const TOAST_DURATION = 3000;

//   // Initial form state
//   const initialForm = useMemo(
//     () => ({
//       product_name: "",
//       product_description: "",
//       product_category: "",
//       product_weight: "1kg",
//       product_price: "",
//       purchase_price: "",
//       product_tax: 0,
//       product_final_price: 0,
//       product_stock: 0,
//       status: true,
//       images: [],
//     }),
//     []
//   );

//   // State
//   const [form, setForm] = useState(initialForm);
//   const [products, setProducts] = useState([]);
//   const [feedbacks, setFeedbacks] = useState([]);
//   const [selectedProductId, setSelectedProductId] = useState(null);
//   const [editId, setEditId] = useState(null);
//   const [search, setSearch] = useState("");
//   const [page, setPage] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [toast, setToast] = useState("");

//   // Effects
//   useEffect(() => {
//     fetchProducts();
//   }, []);

//   useEffect(() => {
//     const price = Number(form.product_price) || 0;
//     const tax = Number(form.product_tax) || 0;
//     setForm((prev) => ({
//       ...prev,
//       product_final_price: price + tax,
//     }));
//   }, [form.product_price, form.product_tax]);

//   // Auto-hide notifications
//   useEffect(() => {
//     if (toast || error) {
//       const timer = setTimeout(() => {
//         setToast("");
//         setError("");
//       }, TOAST_DURATION);
//       return () => clearTimeout(timer);
//     }
//   }, [toast, error]);

//   // API Functions
//   const fetchProducts = useCallback(async () => {
//     try {
//       setLoading(true);
//       const res = await getData("/getAllProductRajlaxmi");
//       setProducts(res.data || []);
//     } catch {
//       setError("Failed to load products");
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   const fetchFeedback = useCallback(async (productId) => {
//     try {
//       const res = await axios.get(`/api/feedback/${productId}`);
//       setFeedbacks(res.data || []);
//     } catch {
//       setFeedbacks([]);
//     }
//   }, []);

//   // Form Handlers
//   const handleChange = useCallback((e) => {
//     const { name, value, type, checked } = e.target;
//     setForm((prev) => ({
//       ...prev,
//       [name]: type === "checkbox" ? checked : value,
//     }));
//   }, []);

//   const handleImages = useCallback(
//     async (e) => {
//       const files = Array.from(e.target.files);
//       if (files.length + form.images.length > MAX_IMAGES) {
//         setError(`Maximum ${MAX_IMAGES} images allowed`);
//         return;
//       }

//       try {
//         const base64Images = await Promise.all(
//           files.map((file) => fileToBase64(file))
//         );
//         setForm((prev) => ({
//           ...prev,
//           images: [...prev.images, ...base64Images],
//         }));
//       } catch {
//         setError("Failed to process images");
//       }
//     },
//     [form.images.length]
//   );

//   const removeImage = useCallback((index) => {
//     setForm((prev) => ({
//       ...prev,
//       images: prev.images.filter((_, i) => i !== index),
//     }));
//   }, []);

//   const resetForm = useCallback(() => {
//     setForm(initialForm);
//     setEditId(null);
//     setSelectedProductId(null);
//     setFeedbacks([]);
//   }, [initialForm]);

//   // CRUD Operations
//   const submitForm = useCallback(
//     async (e) => {
//       e.preventDefault();
//       if (!form.product_name || !form.product_category || !form.product_price) {
//         setError("Please fill required fields");
//         return;
//       }

//       try {
//         setLoading(true);
//         const payload = {
//           product_name: form.product_name,
//           product_description: form.product_description || null,
//           product_category: form.product_category,
//           product_weight: form.product_weight,
//           product_price: Number(form.product_price),
//           purchase_price: Number(form.purchase_price) || 0,
//           product_tax: Number(form.product_tax) || 0,
//           product_final_price: Number(form.product_final_price),
//           product_stock: Number(form.product_stock) || 0,
//           status: form.status ? 1 : 0,
//           product_image_1: form.images[0] || null,
//           product_image_2: form.images[1] || null,
//           product_image_3: form.images[2] || null,
//           product_image_4: form.images[3] || null,
//         };

//         if (editId) {
//           await postData("/updateProductById", {
//             ...payload,
//             product_id: editId,
//           });
//           setToast("Product updated successfully");
//         } else {
//           await postData("/createProductRajlaxmi", payload);
//           setToast("Product created successfully");
//         }

//         resetForm();
//         fetchProducts();
//       } catch (err) {
//         setError("Operation failed");
//       } finally {
//         setLoading(false);
//       }
//     },
//     [form, editId, fetchProducts, resetForm]
//   );

//   const editProduct = useCallback(
//     (product) => {
//       setEditId(product.product_id);
//       setForm({
//         product_name: product.product_name || "",
//         product_description: product.product_description || "",
//         product_category: product.product_category || "",
//         product_weight: product.product_weight || "1kg",
//         product_price: product.product_price || "",
//         purchase_price: product.purchase_price || "",
//         product_tax: product.product_tax || 0,
//         product_final_price: product.product_final_price || 0,
//         product_stock: product.product_stock || 0,
//         status: product.status === 1,
//         images: [],
//       });
//       setSelectedProductId(product.product_id);
//       fetchFeedback(product.product_id);
//       window.scrollTo({ top: 0, behavior: "smooth" });
//     },
//     [fetchFeedback]
//   );

//   const deleteProduct = useCallback(
//     async (id) => {
//       if (!window.confirm("Are you sure you want to delete this product?"))
//         return;

//       try {
//         await postData("/deleteProductRajlaxmiById/" + id);
//         setToast("Product deleted successfully");
//         fetchProducts();
//         if (selectedProductId === id) {
//           setSelectedProductId(null);
//           setFeedbacks([]);
//         }
//       } catch {
//         setError("Delete failed");
//       }
//     },
//     [fetchProducts, selectedProductId]
//   );

//   // Computed values
//   const filteredProducts = useMemo(
//     () =>
//       products.filter(
//         (p) =>
//           p.product_name?.toLowerCase().includes(search.toLowerCase()) ||
//           p.product_category?.toLowerCase().includes(search.toLowerCase())
//       ),
//     [products, search]
//   );

//   const paginated = useMemo(
//     () => filteredProducts.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT),
//     [filteredProducts, page]
//   );

//   const totalPages = useMemo(
//     () => Math.ceil(filteredProducts.length / PAGE_LIMIT),
//     [filteredProducts.length]
//   );

//   const avgRating = useMemo(
//     () =>
//       feedbacks.length > 0
//         ? feedbacks.reduce((a, b) => a + Number(b.rating || 0), 0) /
//           feedbacks.length
//         : 0,
//     [feedbacks]
//   );

//   // Render
//   return (
//     <div className="admin-product-container">
//       {/* Notifications */}
//       {(toast || error) && (
//         <div className={`toast ${error ? "error" : ""}`}>{toast || error}</div>
//       )}

//       {/* Product Form */}
//       <form onSubmit={submitForm} className="product-form">
//         <h2>{editId ? "Update Product" : "Add Product"}</h2>

//         <div className="form-grid">
//           {/* Form fields - unchanged structure but better organized */}
//           <div className="form-group">
//             <label>Product Name *</label>
//             <input
//               name="product_name"
//               placeholder="Enter product name"
//               value={form.product_name}
//               onChange={handleChange}
//               required
//               className="input"
//             />
//           </div>

//           <div className="form-group">
//             <label>Category *</label>
//             <input
//               name="product_category"
//               placeholder="Enter category"
//               value={form.product_category}
//               onChange={handleChange}
//               required
//               className="input"
//             />
//           </div>

//           <div className="form-group">
//             <label>Weight</label>
//             <select
//               name="product_weight"
//               value={form.product_weight}
//               onChange={handleChange}
//               className="select"
//             >
//               <option value="1kg">1kg</option>
//               <option value="5kg">5kg</option>
//               <option value="10kg">10kg</option>
//               <option value="30kg">30kg</option>
//             </select>
//           </div>

//           <div className="form-group">
//             <label>Product Price *</label>
//             <input
//               type="number"
//               name="product_price"
//               placeholder="0.00"
//               value={form.product_price}
//               onChange={handleChange}
//               required
//               className="input"
//               min="0"
//               step="0.01"
//             />
//           </div>

//           <div className="form-group">
//             <label>Purchase Price</label>
//             <input
//               type="number"
//               name="purchase_price"
//               placeholder="0.00"
//               value={form.purchase_price}
//               onChange={handleChange}
//               className="input"
//               min="0"
//               step="0.01"
//             />
//           </div>

//           <div className="form-group">
//             <label>Tax (%)</label>
//             <input
//               type="number"
//               name="product_tax"
//               placeholder="0.00"
//               value={form.product_tax}
//               onChange={handleChange}
//               className="input"
//               min="0"
//               step="0.01"
//             />
//           </div>

//           <div className="form-group">
//             <label>Final Price</label>
//             <input
//               type="number"
//               name="product_final_price"
//               value={form.product_final_price}
//               readOnly
//               className="input readonly"
//             />
//           </div>

//           <div className="form-group">
//             <label>Stock Quantity</label>
//             <input
//               type="number"
//               name="product_stock"
//               placeholder="0"
//               value={form.product_stock}
//               onChange={handleChange}
//               className="input"
//               min="0"
//             />
//           </div>

//           <div className="form-group full-width">
//             <label>Description</label>
//             <textarea
//               name="product_description"
//               placeholder="Enter product description..."
//               value={form.product_description}
//               onChange={handleChange}
//               className="textarea"
//               rows={4}
//             />
//           </div>

//           <div className="image-upload-section">
//             <label>Product Images (Max {MAX_IMAGES})</label>
//             <input
//               type="file"
//               multiple
//               accept="image/*"
//               onChange={handleImages}
//               className="image-upload-input"
//             />
//             <div className="image-preview-container">
//               {form.images.map((img, i) => (
//                 <div key={i} className="image-preview-item">
//                   <img src={img} alt={`Preview ${i + 1}`} />
//                   <button
//                     type="button"
//                     onClick={() => removeImage(i)}
//                     className="image-remove-btn"
//                   >
//                     ✕
//                   </button>
//                 </div>
//               ))}
//             </div>
//           </div>

//           <label className="checkbox-label">
//             <input
//               type="checkbox"
//               name="status"
//               checked={form.status}
//               onChange={handleChange}
//             />
//             Active Status
//           </label>

//           <div className="form-actions">
//             <button className="btn-primary" type="submit" disabled={loading}>
//               {loading
//                 ? "Processing..."
//                 : editId
//                 ? "Update Product"
//                 : "Add Product"}
//             </button>
//             <button
//               type="button"
//               onClick={resetForm}
//               className="btn-secondary"
//               disabled={loading}
//             >
//               Reset Form
//             </button>
//           </div>
//         </div>
//       </form>

//       {/* Products Table */}
//       <div className="table-section">
//         <div className="table-header">
//           <input
//             placeholder="Search by name or category..."
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1);
//             }}
//             className="search-input"
//           />
//           <div className="stats">
//             Showing {paginated.length} of {filteredProducts.length} products
//           </div>
//         </div>

//         {loading ? (
//           <div className="loading-state">Loading products...</div>
//         ) : paginated.length === 0 ? (
//           <div className="empty-state">
//             <p>No products found</p>
//             {search && <p>Try adjusting your search</p>}
//           </div>
//         ) : (
//           <>
//             <div className="table-wrapper">
//               <table className="product-table">
//                 <thead>
//                   <tr>
//                     <th>ID</th>
//                     <th>Name</th>
//                     <th>Category</th>
//                     <th>Weight</th>
//                     <th>Price</th>
//                     <th>Stock</th>
//                     <th>Status</th>
//                     <th>Created</th>
//                     <th>Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {paginated.map((p) => (
//                     <tr key={p.product_id}>
//                       <td>{p.product_id}</td>
//                       <td>{p.product_name}</td>
//                       <td>{p.product_category}</td>
//                       <td>{p.product_weight}</td>
//                       <td>₹{Number(p.product_price).toFixed(2)}</td>
//                       <td>{p.product_stock}</td>
//                       <td>
//                         <span
//                           className={`status-badge ${
//                             p.status ? "active" : "inactive"
//                           }`}
//                         >
//                           {p.status ? "Active" : "Inactive"}
//                         </span>
//                       </td>
//                       <td>{new Date(p.created_at).toLocaleDateString()}</td>
//                       <td>
//                         <div className="table-actions">
//                           <button
//                             onClick={() => editProduct(p)}
//                             className="action-btn edit"
//                           >
//                             Edit
//                           </button>
//                           <button
//                             onClick={() => deleteProduct(p.product_id)}
//                             className="action-btn delete"
//                           >
//                             Delete
//                           </button>
//                         </div>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>

//             {/* Pagination */}
//             {totalPages > 1 && (
//               <div className="pagination">
//                 <button
//                   onClick={() => setPage(page - 1)}
//                   disabled={page === 1}
//                   className="btn-secondary"
//                 >
//                   Previous
//                 </button>
//                 <span>
//                   Page {page} of {totalPages}
//                 </span>
//                 <button
//                   onClick={() => setPage(page + 1)}
//                   disabled={page === totalPages}
//                   className="btn-secondary"
//                 >
//                   Next
//                 </button>
//               </div>
//             )}
//           </>
//         )}
//       </div>

//       {/* Feedback Section */}
//       {selectedProductId && (
//         <div className="feedback-section">
//           <div className="feedback-header">
//             Customer Feedback
//             <span className="avg-rating">
//               ⭐ {avgRating.toFixed(1)} Average
//             </span>
//           </div>
//           {feedbacks.length === 0 ? (
//             <div className="empty-state">No feedback available</div>
//           ) : (
//             <div className="feedback-list">
//               {feedbacks.map((f, i) => (
//                 <div key={i} className="feedback-item">
//                   <div className="feedback-user">
//                     {f.user_name}
//                     <span className="feedback-rating">
//                       {"⭐".repeat(Number(f.rating) || 0)}
//                     </span>
//                   </div>
//                   <div className="feedback-email">{f.user_email}</div>
//                   <div className="feedback-text">{f.feedback}</div>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// };

// export default AdminProductManagement;
