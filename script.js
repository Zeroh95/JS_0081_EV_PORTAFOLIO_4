

// 1.

// class Producto {
//     static ultimoId = 1;
//     constructor(nombre, precio, categoria, descripcion) {
//         if (!nombre) throw new Error("El nombre no puede estar vacío");
//         if (!precio) throw new Error("El precio no puede estar vacío");
//         if (!categoria) throw new Error("La categoría no puede estar vacía");
//         if (!descripcion) throw new Error("La descripción no puede estar vacía");

//         if (typeof nombre !== "string") {
//             throw new TypeError("El nombre debe ser un texto");
//         }
//         if (typeof precio !== "number") {
//             throw new TypeError("El precio debe ser un número");
//         }
//         if (typeof categoria !== "string") {
//             throw new TypeError("La categoría debe ser un texto");
//         }
//         if (typeof descripcion !== "string") {
//             throw new TypeError("La descripción debe ser un texto");
//         }
        
//         this.id = Producto.ultimoId++;
//         this.nombre = nombre;
//         this.precio = precio;
//         this.categoria= categoria;
//         this.descripcion = descripcion;
//     }

//     mostrarDetalles = () => {
//         console.log(
//             `Producto #${this.id}\n` +
//             `Nombre: ${this.nombre}\n` +
//             `Precio: ${this.precio}\n` +
//             `Categoría: ${this.categoria}\n` +
//             `Descripción: ${this.descripcion}`
//         );
//     }
// };


// 5.

const PLACEHOLDER_IMG = 'https://placehold.co/640x480?text=Sin+imagen';
    const FX_RATE_USD_CLP = 900;

    class Producto {
      constructor(nombre, precioUSD, categoria, descripcion, imagen, id) {
        this.id = id;
        this.nombre = nombre;
        this.precioUSD = Number(precioUSD);
        this.categoria = categoria || 'Sin categoría';
        this.descripcion = descripcion || '';
        this.imagen = Array.isArray(imagen) ? imagen[0] || PLACEHOLDER_IMG : (imagen || PLACEHOLDER_IMG);
      }
    }

    const cart = new Map();
    let productosCache = [];
    const state = { currency: 'USD', locale: navigator.language || 'es-CL', rateUSDCLP: FX_RATE_USD_CLP };

    const $ = sel => document.querySelector(sel);

    const convertFromUSD = nUSD => state.currency === 'USD' ? nUSD : nUSD * state.rateUSDCLP;

    const formatMoney = n => new Intl.NumberFormat(state.locale, { style: 'currency', currency: state.currency, maximumFractionDigits: state.currency==='CLP'?0:2 }).format(n);

    const getSubtotalUSD = () => Array.from(cart.values()).reduce((acc,{producto,qty})=>acc+producto.precioUSD*qty,0);

    async function fetchProductos() {
      try {
        const res = await fetch('https://api.escuelajs.co/api/v1/products');
        const data = await res.json();
        return data.slice(0,8).map(p => new Producto(
          p.title,
          p.price,
          p.category?.name || 'Sin categoría',
          p.description,
          Array.isArray(p.images)?p.images:[p.images],
          p.id
        ));
      } catch (err) { console.error(err); return []; }
    }

    function renderProductos(productos) {
      const cont = $('#products');
      cont.innerHTML = '';
      const tpl = $('#product-card-tpl');
      productos.forEach(prod => {
        const node = tpl.content.cloneNode(true);
        const img = node.querySelector('img');
        img.src = prod.imagen;
        img.alt = prod.nombre;
        img.onerror = () => { img.src = PLACEHOLDER_IMG; };
        node.querySelector('.title').textContent = prod.nombre;
        node.querySelector('.category').textContent = prod.categoria;
        node.querySelector('.price').textContent = formatMoney(convertFromUSD(prod.precioUSD));
        node.querySelector('.desc').textContent = prod.descripcion;
        node.querySelector('.add').addEventListener('click',()=>addToCart(prod));
        cont.appendChild(node);
      });
    }

    function renderCart() {
      const list = $('#cart-list');
      list.innerHTML = '';
      if(cart.size===0){
        list.innerHTML='<div class="cart-empty">Tu carrito está vacío</div>';
      } else {
        cart.forEach(({producto,qty})=>{
          const item = document.createElement('div');
          item.className='cart-item';
          item.innerHTML=`
            <div><strong>${producto.nombre}</strong><div class="muted">${formatMoney(convertFromUSD(producto.precioUSD))} c/u</div></div>
            <div class="qty">
              <button class="icon" data-action="dec">−</button>
              <span>${qty}</span>
              <button class="icon" data-action="inc">+</button>
              <button class="icon secondary" data-action="rm">✕</button>
            </div>`;
          item.querySelector('[data-action="dec"]').addEventListener('click',()=>updateQty(producto,-1));
          item.querySelector('[data-action="inc"]').addEventListener('click',()=>updateQty(producto,+1));
          item.querySelector('[data-action="rm"]').addEventListener('click',()=>removeFromCart(producto));
          list.appendChild(item);
        });
      }
      const subtotalUSD = getSubtotalUSD();
      const displaySubtotal = convertFromUSD(subtotalUSD);
      $('#cart-subtotal').textContent = formatMoney(displaySubtotal);
      $('#cart-total').textContent = formatMoney(displaySubtotal);
      $('#cart-count').textContent = String(Array.from(cart.values()).reduce((a,v)=>a+v.qty,0));
      const disabled = cart.size===0;
      $('#checkout').disabled=disabled;
      $('#clear-cart').disabled=disabled;
    }

    function addToCart(producto){
      const current=cart.get(producto.id)||{producto,qty:0};
      current.qty++;
      cart.set(producto.id,current);
      renderCart();
    }

    function updateQty(producto,delta){
      const entry=cart.get(producto.id);
      if(!entry) return;
      entry.qty+=delta;
      if(entry.qty<=0) cart.delete(producto.id); else cart.set(producto.id,entry);
      renderCart();
    }

    function removeFromCart(producto){ cart.delete(producto.id); renderCart(); }

    $('#clear-cart').addEventListener('click',()=>{cart.clear();renderCart();});
    $('#checkout').addEventListener('click',()=>{alert('¡Gracias por tu compra! (demo)'); cart.clear(); renderCart();});
    $('#currency').addEventListener('change',(e)=>{ state.currency=e.target.value; renderProductos(productosCache); renderCart();});

    function updateFxNote(){
      $('#fx-note').textContent=`Tasa: 1 USD = ${new Intl.NumberFormat(state.locale).format(state.rateUSDCLP)} CLP`;
    }

    (async()=>{
      updateFxNote();
      productosCache = await fetchProductos();
      renderProductos(productosCache);
      renderCart();
    })();
