import 'dotenv/config'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { Restaurant } from '../models/Restaurant.js'
import { User } from '../models/User.js'
import { Table } from '../models/Table.js'
import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'
import { Customer, pickAvatarColor } from '../models/Customer.js'
import { clearMenuCache } from '../utils/menuCache.js'
import { isBlockedPassword } from '../utils/passwordPolicy.js'

export const seedDemo = async (shouldExit = false) => {
  const email = process.env.DEMO_OWNER_EMAIL
  const password = process.env.DEMO_OWNER_PASSWORD

  if (!email || !password) {
    console.error('\n❌ ERROR: DEMO_OWNER_EMAIL and DEMO_OWNER_PASSWORD must be defined in .env')
    console.error('Please configure them in server/.env\n')
    if (shouldExit) process.exit(1)
    throw new Error('DEMO_OWNER_EMAIL and DEMO_OWNER_PASSWORD must be defined in .env')
  }

  if (isBlockedPassword(password)) {
    console.warn('⚠️  Security Warning: DEMO_OWNER_PASSWORD is in the common password blocklist.')
  }

  console.log('\n============================================================')
  console.log('🚀 SEEDING DEMO RESTAURANT: Demo Cafe (demo-cafe)')
  console.log('============================================================')

  try {
    // 1. Create or update Demo Cafe restaurant
    const slug = 'demo-cafe'
    let restaurant = await Restaurant.findOne({ slug })

    const pilotEndsAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days pilot

    if (!restaurant) {
      restaurant = await Restaurant.create({
        ...(process.env.USE_MEMORY_DB === 'true'
          ? { _id: new mongoose.Types.ObjectId('660000000000000000000001') }
          : {}),
        name: 'Demo Cafe',
        slug,
        phone: '9876500000',
        email: 'hello@democafe.in',
        whatsappNumber: '919876500000',
        city: 'Jaipur',
        address: '14, MI Road, Near Raj Mandir Cinema, Jaipur',
        logoUrl: '',
        isActive: true,
        plan: {
          status: 'pilot',
          pilotEndsAt,
        },
        settings: {
          currency: 'INR',
          taxPercent: 5,
          serviceChargePercent: 0,
          wifiName: 'DemoCafe_Guest',
          wifiPassword: 'DemoCafe@2026',
          googleReviewUrl: 'https://www.google.com/maps/search/?api=1&query=Demo+Cafe+Jaipur',
          upiId: 'democafe@upi',
          bankDetails: 'Demo Cafe • HDFC Bank • A/C 50200012345678 • IFSC HDFC0000123',
          brandColor: '#f97316',
          themeMode: 'light',
          coupons: [
            {
              code: 'WELCOME20',
              type: 'percent',
              value: 20,
              minOrder: 0,
              isActive: true,
            },
            {
              code: 'BDAY25',
              type: 'percent',
              value: 25,
              minOrder: 0,
              isActive: true,
            },
          ],
          paymentModes: {
            upi: true,
            card: true,
            cash: true,
            bankTransfer: true,
          },
        },
      })
      console.log(`✅ Created Restaurant: ${restaurant.name} (slug: ${restaurant.slug})`)
    } else {
      restaurant.isActive = true
      restaurant.plan.status = 'active'
      await restaurant.save()
      console.log(`ℹ️ Existing Restaurant found: ${restaurant.name} (updated to active)`)
    }

    const restaurantId = restaurant._id

    // 2. Create or update Demo Owner User
    const normalizedEmail = email.toLowerCase().trim()
    let owner = await User.findOne({ email: normalizedEmail })

    const passwordHash = await User.hashPassword(password)

    if (!owner) {
      owner = await User.create({
        ...(process.env.USE_MEMORY_DB === 'true'
          ? { _id: new mongoose.Types.ObjectId('660000000000000000000011') }
          : {}),
        restaurantId,
        name: 'Demo Cafe Owner',
        email: normalizedEmail,
        phone: '9876500000',
        passwordHash,
        role: 'owner',
        isActive: true,
      })
      console.log(`✅ Created Owner User: ${owner.email}`)
    } else {
      owner.restaurantId = restaurantId
      owner.role = 'owner'
      owner.isActive = true
      owner.passwordHash = passwordHash
      await owner.save()
      console.log(`ℹ️ Existing Owner User updated: ${owner.email}`)
    }

    // Helper to seed/update role accounts for Demo Cafe
    const DEV_ROLE_IDS = {
      manager: '660000000000000000000012',
      reception: '660000000000000000000013',
      staff: '660000000000000000000014',
    }
    const seedStaffAccount = async ({ envEmail, envPass, role, defaultName, defaultPhone }) => {
      if (!envEmail || !envPass) {
        console.warn(`⚠️ Skipping demo ${role} account: DEMO_${role.toUpperCase()}_EMAIL or DEMO_${role.toUpperCase()}_PASSWORD is not configured in .env`)
        return null
      }
      if (isBlockedPassword(envPass)) {
        console.warn(`⚠️  Security Warning: DEMO_${role.toUpperCase()}_PASSWORD is in the common password blocklist.`)
      }
      const normEmail = envEmail.toLowerCase().trim()
      let user = await User.findOne({ email: normEmail })
      const pwdHash = await User.hashPassword(envPass)

      if (!user) {
        user = await User.create({
          ...(process.env.USE_MEMORY_DB === 'true' && DEV_ROLE_IDS[role]
            ? { _id: new mongoose.Types.ObjectId(DEV_ROLE_IDS[role]) }
            : {}),
          restaurantId,
          name: defaultName,
          email: normEmail,
          phone: defaultPhone,
          passwordHash: pwdHash,
          role,
          isActive: true,
        })
        console.log(`✅ Created ${role} User: ${user.email}`)
      } else {
        user.restaurantId = restaurantId
        user.role = role
        user.isActive = true
        user.passwordHash = pwdHash
        await user.save()
        console.log(`ℹ️ Existing ${role} User updated: ${user.email}`)
      }
      return user
    }

    // Seed Manager, Reception, Staff
    await seedStaffAccount({
      envEmail: process.env.DEMO_MANAGER_EMAIL,
      envPass: process.env.DEMO_MANAGER_PASSWORD,
      role: 'manager',
      defaultName: 'Demo Manager',
      defaultPhone: '9876500001',
    })

    await seedStaffAccount({
      envEmail: process.env.DEMO_RECEPTION_EMAIL,
      envPass: process.env.DEMO_RECEPTION_PASSWORD,
      role: 'reception',
      defaultName: 'Demo Receptionist',
      defaultPhone: '9876500002',
    })

    await seedStaffAccount({
      envEmail: process.env.DEMO_STAFF_EMAIL,
      envPass: process.env.DEMO_STAFF_PASSWORD,
      role: 'staff',
      defaultName: 'Demo Waiter',
      defaultPhone: '9876500003',
    })

    // 3. Seed 10 Tables (1 to 10)
    console.log('Seeding 10 restaurant tables...')
    for (let i = 1; i <= 10; i++) {
      const numStr = i.toString()
      const section = i <= 6 ? 'Main Dining Hall' : 'Open Air Terrace'
      let table = await Table.findOne({ restaurantId, number: numStr }).select('+qrToken')
      if (!table) {
        await Table.create({
          restaurantId,
          number: numStr,
          label: `Table ${numStr}`,
          section,
          isActive: true,
          qrToken: crypto.randomBytes(16).toString('hex'),
          qrTokenRotatedAt: new Date(),
        })
      } else {
        table.label = `Table ${numStr}`
        table.section = section
        table.isActive = true
        if (!table.qrToken) {
          table.qrToken = crypto.randomBytes(16).toString('hex')
          table.qrTokenRotatedAt = new Date()
        }
        await table.save()
      }
    }
    console.log('✅ 10 Tables verified/upserted (Table 1 - Table 10)')

    // 4. Seed Categories
    console.log('Seeding 6 realistic categories...')
    const categoryDefs = [
      { name: 'Cold Coffee & Drinks', nameHi: 'कोल्ड कॉफ़ी और पेय', sortOrder: 1 },
      { name: 'Starters & Snacks', nameHi: 'स्टार्टर्स और स्नैक्स', sortOrder: 2 },
      { name: 'Sabzi & Curries', nameHi: 'सब्ज़ी और करी', sortOrder: 3 },
      { name: 'Rotis & Breads', nameHi: 'रोटी और ब्रेड्स', sortOrder: 4 },
      { name: 'Fast Food & Street Treats', nameHi: 'फास्ट फूड और चाट', sortOrder: 5 },
      { name: 'Desserts & Shakes', nameHi: 'मिठाई और शेक्स', sortOrder: 6 },
    ]

    const categoryMap = {}
    for (const catDef of categoryDefs) {
      let cat = await Category.findOne({ restaurantId, name: catDef.name })
      if (!cat) {
        cat = await Category.create({
          restaurantId,
          name: catDef.name,
          nameHi: catDef.nameHi,
          sortOrder: catDef.sortOrder,
          isActive: true,
        })
      } else {
        cat.nameHi = catDef.nameHi
        cat.sortOrder = catDef.sortOrder
        cat.isActive = true
        await cat.save()
      }
      categoryMap[cat.name] = cat._id
    }
    console.log('✅ 6 Categories upserted')

    // 5. Seed Menu Items (approx 26 items)
    console.log('Seeding ~26 realistic Indian cafe menu items...')
    const menuDefs = [
      // Category 1: Cold Coffee & Drinks
      {
        category: 'Cold Coffee & Drinks',
        name: 'Classic Cold Coffee',
        nameHi: 'क्लासिक कोल्ड कॉफ़ी',
        description: 'Rich creamy blend of slow-brewed espresso, chilled milk, and vanilla cream.',
        price: 120,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/classic-cold-coffee.webp',
        hasSpiceLevel: false,
        extras: [
          { name: 'Vanilla Ice Cream Scoop', price: 30 },
          { name: 'Hazelnut Flavor Shot', price: 40 },
        ],
        sortOrder: 1,
      },
      {
        category: 'Cold Coffee & Drinks',
        name: 'Iced Caramel Macchiato',
        nameHi: 'आइस्ड कारमेल मैकिएटो',
        description: 'Freshly pulled espresso poured over cold milk and rich caramel drizzle.',
        price: 160,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/iced-caramel-macchiato.webp',
        hasSpiceLevel: false,
        sortOrder: 2,
      },
      {
        category: 'Cold Coffee & Drinks',
        name: 'Fresh Mint Lime Soda',
        nameHi: 'फ्रेश मिंट लाइम सोडा',
        description: 'Refreshing sparkling cooler with fresh mint leaves and black salt.',
        price: 85,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/fresh-mint-lime-soda.webp',
        hasSpiceLevel: false,
        sortOrder: 3,
      },
      {
        category: 'Cold Coffee & Drinks',
        name: 'Kulhad Masala Chai',
        nameHi: 'कुल्हड़ मसाला चाय',
        description: 'Steaming ginger cardamom tea served in traditional clay kulhad.',
        price: 50,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/kulhad-masala-chai.webp',
        hasSpiceLevel: false,
        sortOrder: 4,
      },

      // Category 2: Starters & Snacks
      {
        category: 'Starters & Snacks',
        name: 'Tandoori Paneer Tikka',
        nameHi: 'तंदूरी पनीर टिक्का',
        description: 'Fresh cottage cheese cubes marinated in spiced yogurt and grilled in tandoor.',
        price: 240,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/tandoori-paneer-tikka.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        extras: [{ name: 'Mint Chutney & Onion Salad', price: 20 }],
        sortOrder: 1,
      },
      {
        category: 'Starters & Snacks',
        name: 'Crispy Corn Salt & Pepper',
        nameHi: 'क्रिस्पी कॉर्न साल्ट एंड पेपर',
        description: 'Golden fried sweet corn tossed with scallions, crushed pepper, and lime.',
        price: 190,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/crispy-corn.webp',
        hasSpiceLevel: true,
        sortOrder: 2,
      },
      {
        category: 'Starters & Snacks',
        name: 'Crispy Veg Spring Rolls',
        nameHi: 'क्रंची वेज स्प्रिंग रोल्स',
        description: 'Thin crispy rolls stuffed with shredded veggies, served with sweet chili dip.',
        price: 170,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/veg-spring-rolls.webp',
        sortOrder: 3,
      },
      {
        category: 'Starters & Snacks',
        name: 'Murgh Malai Tikka',
        nameHi: 'मुर्ग मलाई टिक्का',
        description: 'Tender chicken morsels in creamy cashew marinade, charred to perfection.',
        price: 290,
        isVeg: false,
        imageUrl: '/uploads/demo-dishes/murgh-malai-tikka.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium'],
        sortOrder: 4,
      },
      {
        category: 'Starters & Snacks',
        name: 'Chicken Tikka',
        nameHi: 'चिकन टिक्का',
        description: 'Succulent boneless chicken chunks marinated in aromatic spices and roasted in tandoor.',
        price: 290,
        isVeg: false,
        imageUrl: '/uploads/demo-dishes/chicken-tikka.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        sortOrder: 6,
      },
      {
        category: 'Starters & Snacks',
        name: 'Chilli Paneer Dry',
        nameHi: 'चिली पनीर ड्राई',
        description: 'Wok-tossed paneer cubes with bell peppers, garlic, and fiery soy sauce.',
        price: 220,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/chilli-paneer.webp',
        hasSpiceLevel: true,
        spiceLevels: ['medium', 'spicy', 'extra spicy'],
        sortOrder: 5,
      },

      // Category 3: Sabzi & Curries
      {
        category: 'Sabzi & Curries',
        name: 'Paneer Butter Masala',
        nameHi: 'पनीर बटर मसाला',
        description: 'Soft paneer cooked in a rich, buttery, velvety tomato cashew gravy.',
        price: 280,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/paneer-butter-masala.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        extras: [
          { name: 'Extra Butter Cube', price: 20 },
          { name: 'Extra Makhani Gravy', price: 60 },
        ],
        sortOrder: 1,
      },
      {
        category: 'Sabzi & Curries',
        name: 'Dal Makhani Slow Cooked',
        nameHi: 'दाल मखनी स्लो कुक्ड',
        description: 'Black lentils slow cooked overnight on charcoal with butter and cream.',
        price: 240,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/dal-makhani.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium'],
        sortOrder: 2,
      },
      {
        category: 'Sabzi & Curries',
        name: 'Kadhai Paneer',
        nameHi: 'कढ़ाई पनीर',
        description: 'Paneer simmered with roasted coriander seeds and crunchy bell peppers.',
        price: 270,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/kadhai-paneer.webp',
        hasSpiceLevel: true,
        spiceLevels: ['medium', 'spicy'],
        sortOrder: 3,
      },
      {
        category: 'Sabzi & Curries',
        name: 'Old Delhi Butter Chicken',
        nameHi: 'ओल्ड दिल्ली बटर चिकन',
        description: 'Smoked tandoori chicken simmered in aromatic silk tomato cream gravy.',
        price: 340,
        isVeg: false,
        imageUrl: '/uploads/demo-dishes/old-delhi-butter-chicken.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        sortOrder: 4,
      },
      {
        category: 'Sabzi & Curries',
        name: 'Butter Chicken',
        nameHi: 'बटर चिकन',
        description: 'Tender chicken simmered in rich velvety tomato cashew butter gravy.',
        price: 340,
        isVeg: false,
        imageUrl: '/uploads/demo-dishes/butter-chicken.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        extras: [
          { name: 'Extra Butter Cube', price: 20 },
          { name: 'Extra Makhani Gravy', price: 60 },
        ],
        sortOrder: 6,
      },
      {
        category: 'Sabzi & Curries',
        name: 'Lasooni Palak Paneer',
        nameHi: 'लहसुनी पालक पनीर',
        description: 'Creamy spinach puree tempered with roasted garlic cloves and tender paneer.',
        price: 260,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/palak-paneer.webp',
        hasSpiceLevel: true,
        sortOrder: 5,
      },

      // Category 4: Rotis & Breads
      {
        category: 'Rotis & Breads',
        name: 'Butter Naan',
        nameHi: 'बटर नान',
        description: 'Soft tandoori leavened flatbread brushed with golden butter.',
        price: 60,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/butter-naan.webp',
        sortOrder: 1,
      },
      {
        category: 'Rotis & Breads',
        name: 'Garlic Butter Naan',
        nameHi: 'गार्लिक बटर नान',
        description: 'Infused with roasted chopped garlic and fresh cilantro leaves.',
        price: 75,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/garlic-naan.webp',
        sortOrder: 2,
      },
      {
        category: 'Rotis & Breads',
        name: 'Laccha Paratha',
        nameHi: 'लच्छा पराठा',
        description: 'Multi-layered flaky whole wheat bread cooked in tandoor.',
        price: 55,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/laccha-paratha.webp',
        sortOrder: 3,
      },
      {
        category: 'Rotis & Breads',
        name: 'Tandoori Roti with Butter',
        nameHi: 'तंदूरी रोटी मक्खन मार के',
        description: 'Crisp whole wheat flatbread made fresh in clay oven.',
        price: 30,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/tandoori-roti.webp',
        sortOrder: 4,
      },

      // Category 5: Fast Food & Street Treats
      {
        category: 'Fast Food & Street Treats',
        name: 'Bombay Grilled Masala Sandwich',
        nameHi: 'बॉम्बे ग्रिल्ड मसाला सैंडविच',
        description: 'Layered with spiced potatoes, beetroot, cucumber, and spicy green chutney.',
        price: 150,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/bombay-sandwich.webp',
        extras: [{ name: 'Melted Mozzarella Cheese', price: 40 }],
        sortOrder: 1,
      },
      {
        category: 'Fast Food & Street Treats',
        name: 'Veggie Supreme Cheese Burger',
        nameHi: 'वेजी सुप्रीम चीज़ बर्गर',
        description: 'Herb potato patty, molten cheese slice, crisp lettuce and house burger sauce.',
        price: 160,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/veggie-burger.webp',
        extras: [
          { name: 'Extra Cheese Slice', price: 30 },
          { name: 'French Fries Side', price: 60 },
        ],
        sortOrder: 2,
      },
      {
        category: 'Fast Food & Street Treats',
        name: 'Peri Peri Crispy Fries',
        nameHi: 'पेरी पेरी क्रिस्पी फ्राइज़',
        description: 'Skin-on golden fries dusted with African bird eye peri peri blend.',
        price: 130,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/peri-peri-fries.webp',
        hasSpiceLevel: true,
        spiceLevels: ['medium', 'spicy'],
        sortOrder: 3,
      },
      {
        category: 'Fast Food & Street Treats',
        name: 'Desi Veg Hakka Noodles',
        nameHi: 'देसी वेज हक्का नूडल्स',
        description: 'Street-style tossed noodles with crunchy cabbage, capsicum and dark soy.',
        price: 180,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/hakka-noodles.webp',
        hasSpiceLevel: true,
        sortOrder: 4,
      },
      {
        category: 'Fast Food & Street Treats',
        name: 'Special Butter Pav Bhaji',
        nameHi: 'स्पेशल बटर पाव भाजी',
        description: 'Spiced mashed vegetable bhaji loaded with Amul butter, served with 2 warm pavs.',
        price: 160,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/pav-bhaji.webp',
        extras: [
          { name: 'Extra Pav Pair (2 pcs)', price: 40 },
          { name: 'Extra Butter Topping', price: 20 },
        ],
        sortOrder: 5,
      },
      {
        category: 'Fast Food & Street Treats',
        name: 'Egg Bhurji',
        nameHi: 'एग भुर्जी',
        description: 'Street-style spiced scrambled eggs tossed with chopped onions, tomatoes, and green chillies.',
        price: 160,
        isVeg: false,
        imageUrl: '/uploads/demo-dishes/egg-bhurji.webp',
        hasSpiceLevel: true,
        spiceLevels: ['mild', 'medium', 'spicy'],
        extras: [{ name: 'Extra Pav Pair (2 pcs)', price: 40 }],
        sortOrder: 6,
      },

      // Category 6: Desserts & Shakes
      {
        category: 'Desserts & Shakes',
        name: 'Hot Gulab Jamun with Ice Cream',
        nameHi: 'गरम गुलाब जामुन आइसक्रीम के साथ',
        description: 'Two warm mawa gulab jamuns paired with a scoop of Madagascar vanilla.',
        price: 120,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/gulab-jamun.webp',
        sortOrder: 1,
      },
      {
        category: 'Desserts & Shakes',
        name: 'Sizzling Chocolate Walnut Brownie',
        nameHi: 'सिज़लिंग चॉकलेट वॉलनट ब्राउनी',
        description: 'Fudgy walnut brownie on hot sizzler plate with molten Belgian hot fudge.',
        price: 180,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/chocolate-brownie.webp',
        sortOrder: 2,
      },
      {
        category: 'Desserts & Shakes',
        name: 'Belgian Chocolate Thick Shake',
        nameHi: 'बेल्जियन चॉकलेट थिक शेक',
        description: 'Ultra-thick milkshake made with imported Belgian dark cocoa and chocolate chips.',
        price: 190,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/chocolate-shake.webp',
        sortOrder: 3,
      },
      {
        category: 'Desserts & Shakes',
        name: 'Kesar Rabri Kulfi',
        nameHi: 'केसर रबड़ी कुल्फी',
        description: 'Traditional slow-churned saffron pistachio kulfi served on rich chilled rabri.',
        price: 110,
        isVeg: true,
        imageUrl: '/uploads/demo-dishes/kesar-kulfi.webp',
        isAvailable: false, // Intentionally unavailable for testing/demo
        sortOrder: 4,
      },
    ]

    for (const itemDef of menuDefs) {
      const categoryId = categoryMap[itemDef.category]
      if (!categoryId) continue

      const isAvail = itemDef.isAvailable !== undefined ? itemDef.isAvailable : true

      let item = await MenuItem.findOne({ restaurantId, name: itemDef.name })
      if (!item) {
        await MenuItem.create({
          restaurantId,
          categoryId,
          name: itemDef.name,
          nameHi: itemDef.nameHi,
          description: itemDef.description,
          price: itemDef.price,
          isVeg: itemDef.isVeg,
          imageUrl: itemDef.imageUrl || '',
          isAvailable: isAvail,
          hasSpiceLevel: itemDef.hasSpiceLevel || false,
          spiceLevels: itemDef.spiceLevels || ['mild', 'medium', 'spicy'],
          extras: itemDef.extras || [],
          sortOrder: itemDef.sortOrder || 0,
        })
      } else {
        item.categoryId = categoryId
        item.nameHi = itemDef.nameHi
        item.description = itemDef.description
        item.price = itemDef.price
        item.isVeg = itemDef.isVeg
        if (itemDef.imageUrl && !item.imageUrl && !item.image?.url) {
          item.imageUrl = itemDef.imageUrl
        }
        item.isAvailable = isAvail
        item.hasSpiceLevel = itemDef.hasSpiceLevel || false
        if (itemDef.spiceLevels) item.spiceLevels = itemDef.spiceLevels
        if (itemDef.extras) item.extras = itemDef.extras
        await item.save()
      }
    }
    console.log(`✅ ${menuDefs.length} Menu Items seeded/upserted`)

    // Clear public menu cache for demo restaurant
    clearMenuCache(restaurantId, slug)

    // 6. Seed Demo Guest Profiles (Frequent Regulars & Lapsed Guests) if empty
    const existingGuestsCount = await Customer.countDocuments({ restaurantId })
    if (existingGuestsCount === 0) {
      const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000)
      const kNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000)
      const todayMonth = kNow.getUTCMonth() + 1
      const todayDay = kNow.getUTCDate()
      const todayIso = `${kNow.getUTCFullYear() - 26}-${String(todayMonth).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`
      const nextWeek = new Date(kNow.getTime() + 5 * 24 * 60 * 60 * 1000)
      const demoGuests = [
        {
          name: 'Aarav Sharma',
          phone: '9876543210',
          visitCount: 11,
          totalOrders: 15,
          totalSpentPaise: 542000,
          firstVisitAt: daysAgo(75),
          lastVisitAt: daysAgo(2),
          lastTableNumber: '3',
          birthDate: todayIso,
          birthMonth: todayMonth,
          birthDay: todayDay,
        },
        {
          name: 'Priya Verma',
          phone: '9829011223',
          visitCount: 8,
          totalOrders: 11,
          totalSpentPaise: 389000,
          firstVisitAt: daysAgo(62),
          lastVisitAt: daysAgo(1),
          lastTableNumber: '5',
          birthDate: `1999-${String(nextWeek.getUTCMonth() + 1).padStart(2, '0')}-${String(nextWeek.getUTCDate()).padStart(2, '0')}`,
          birthMonth: nextWeek.getUTCMonth() + 1,
          birthDay: nextWeek.getUTCDate(),
        },
        {
          name: 'Rohan Mehta',
          phone: '9782044556',
          visitCount: 6,
          totalOrders: 9,
          totalSpentPaise: 274000,
          firstVisitAt: daysAgo(45),
          lastVisitAt: daysAgo(0),
          lastTableNumber: '2',
        },
        {
          name: 'Sneha Gupta',
          phone: '9928177889',
          visitCount: 4,
          totalOrders: 5,
          totalSpentPaise: 168000,
          firstVisitAt: daysAgo(30),
          lastVisitAt: daysAgo(5),
          lastTableNumber: '7',
        },
        {
          name: 'Kabir Malhotra',
          phone: '9811223344',
          visitCount: 7,
          totalOrders: 9,
          totalSpentPaise: 315000,
          firstVisitAt: daysAgo(90),
          lastVisitAt: daysAgo(24),
          lastTableNumber: '4',
        },
        {
          name: 'Ananya Joshi',
          phone: '9887654321',
          visitCount: 5,
          totalOrders: 6,
          totalSpentPaise: 210000,
          firstVisitAt: daysAgo(85),
          lastVisitAt: daysAgo(34),
          lastTableNumber: '1',
        },
        {
          name: 'Vikram Rathore',
          phone: '9799012345',
          visitCount: 3,
          totalOrders: 4,
          totalSpentPaise: 142000,
          firstVisitAt: daysAgo(50),
          lastVisitAt: daysAgo(19),
          lastTableNumber: '8',
        },
        {
          name: 'Meera Kapoor',
          phone: '9660011223',
          visitCount: 1,
          totalOrders: 1,
          totalSpentPaise: 46000,
          firstVisitAt: daysAgo(3),
          lastVisitAt: daysAgo(3),
          lastTableNumber: '6',
        },
      ]

      await Customer.insertMany(
        demoGuests.map((g) => ({
          ...g,
          restaurantId,
          avatarColor: pickAvatarColor(g.phone + g.name),
        }))
      )
      console.log(`✅ ${demoGuests.length} Demo Guest profiles seeded`)
    }

    console.log('\n============================================================')
    console.log('🎉 DEMO RESTAURANT SEED COMPLETED SUCCESSFULLY!')
    console.log('============================================================')
    console.log(`Restaurant : Demo Cafe`)
    console.log(`Slug       : demo-cafe`)
    console.log(`Public URL : http://localhost:5001/api/public/demo-cafe/menu?table=3`)
    console.log(`Owner User : ${owner.email}`)
    console.log('Password   : [Configured securely in server/.env]')
    console.log('============================================================\n')

    if (shouldExit) {
      process.exit(0)
    }
  } catch (error) {
    console.error('❌ Failed to seed demo restaurant:', error)
    if (shouldExit) {
      process.exit(1)
    }
  } finally {
    if (shouldExit) {
      await mongoose.connection.close()
    }
  }
}

if (process.argv[1] && process.argv[1].includes('seedDemo.js')) {
  connectDB().then(() => seedDemo(true))
}
