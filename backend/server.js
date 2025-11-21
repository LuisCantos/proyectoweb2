const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { syncDatabase } = require('./models');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

syncDatabase();

app.use('/api/auth', require('./routes/auth.route'));
app.use('/api/users', require('./routes/users.route'));
app.use('/api/products', require('./routes/products.route'));
app.use('/api/quotes', require('./routes/quotes.route'));
app.use('/api/cart', require('./routes/cart.route'));
app.use('/api/pdf-quote', require('./routes/pdfQuote.route'));
app.use('/api/estados', require('./routes/estado.route'));
app.use('/api/listas', require('./routes/listaescolar.route'));
app.use('/api/items', require('./routes/itemlista.route'));
app.use('/api/proveedores', require('./routes/proveedor.route'));
app.use('/api/precios', require('./routes/precioproveedor.route'));
app.use('/api/detalles', require('./routes/detallecotizacion.route'));
app.use('/api/ventas', require('./routes/ventas.route'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
