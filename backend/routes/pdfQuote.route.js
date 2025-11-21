const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { Product } = require('../models');
const { auth } = require('../middleware/auth');
const { Op } = require('sequelize');

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'));
    }
  },
});

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^\wáéíóúñü\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractProductNames(text) {
  const lines = text.split(/[\n\r]+/);
  const productNames = [];
  const seenProducts = new Set();

  lines.forEach((line) => {
    let trimmedLine = line.trim();

    if (trimmedLine.length < 3) return;

    const quantityMatch = trimmedLine.match(/^(\d+[\s\-\.x]*)/i);
    let quantity = 1;
    if (quantityMatch) {
      quantity = parseInt(quantityMatch[1]) || 1;
      trimmedLine = trimmedLine.replace(/^(\d+[\s\-\.x]*)/i, '').trim();
    }

    trimmedLine = trimmedLine
      .replace(/^[\-\*\•\◦\▪\→]+\s*/, '')
      .replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ')
      .trim();

    if (trimmedLine.length > 2) {
      const normalized = normalizeText(trimmedLine);
      if (!seenProducts.has(normalized)) {
        seenProducts.add(normalized);
        productNames.push({
          original: trimmedLine,
          normalized: normalized,
          quantity: quantity,
        });
      }
    }
  });

  return productNames;
}

function calculateSimilarity(str1, str2) {
  const s1 = normalizeText(str1);
  const s2 = normalizeText(str2);

  if (s1 === s2) return 100;
  if (s1.includes(s2) || s2.includes(s1)) return 80;

  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);

  let matchCount = 0;
  words1.forEach((w1) => {
    if (words2.some((w2) => w2.includes(w1) || w1.includes(w2))) {
      matchCount++;
    }
  });

  return Math.round(
    (matchCount / Math.max(words1.length, words2.length)) * 100
  );
}

async function findSimilarProducts(productItems) {
  const results = [];
  const allProducts = await Product.findAll();

  for (const item of productItems) {
    try {
      const words = item.normalized.split(/\s+/).filter((w) => w.length > 2);

      if (words.length === 0) continue;

      let foundProducts = [];

      if (words.length === 1) {
        foundProducts = allProducts.filter((p) => {
          const productText = normalizeText(
            `${p.name} ${p.description} ${p.category}`
          );
          return productText.includes(words[0]);
        });
      } else {
        foundProducts = allProducts.filter((p) => {
          const productText = normalizeText(
            `${p.name} ${p.description} ${p.category}`
          );
          const matchCount = words.filter((word) =>
            productText.includes(word)
          ).length;
          return matchCount >= Math.ceil(words.length * 0.5);
        });
      }

      foundProducts = foundProducts
        .map((p) => ({
          product: p,
          similarity: calculateSimilarity(
            item.normalized,
            `${p.name} ${p.description}`
          ),
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 3);

      if (foundProducts.length > 0) {
        results.push({
          searchTerm: item.original,
          quantity: item.quantity,
          found: true,
          products: foundProducts.map((fp) => ({
            _id: fp.product.id.toString(),
            id: fp.product.id,
            name: fp.product.name,
            description: fp.product.description,
            price: parseFloat(fp.product.price),
            stock: fp.product.stock,
            image: fp.product.image,
            category: fp.product.category,
            similarity: fp.similarity,
          })),
        });
      } else {
        results.push({
          searchTerm: item.original,
          quantity: item.quantity,
          found: false,
          products: [],
        });
      }
    } catch (error) {
      console.error(`Error buscando producto: ${item.original}`, error);
    }
  }

  return results;
}

router.post('/process', auth, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No se proporcionó archivo PDF' });
    }

    const pdfData = await pdfParse(req.file.buffer);
    const text = pdfData.text;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        message: 'No se pudo extraer texto del PDF',
      });
    }

    const productNames = extractProductNames(text);

    if (productNames.length === 0) {
      return res.status(400).json({
        message: 'No se encontraron productos en el PDF',
      });
    }

    const results = await findSimilarProducts(productNames);

    res.json({
      success: true,
      extractedText: text.substring(0, 500), // Primeros 500 caracteres
      totalItems: productNames.length,
      results: results,
    });
  } catch (error) {
    console.error('Error procesando PDF:', error);
    res.status(500).json({
      message: 'Error al procesar el PDF',
      error: error.message,
    });
  }
});

module.exports = router;
