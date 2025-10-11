
import express from 'express'
import hbs from 'hbs'
import session from 'express-session'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcrypt'
import multer from 'multer'
import path from 'path'

import { fileURLToPath } from 'url';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express()

app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));

app.use(express.urlencoded({ extended: true }));


//––-------------------------------------------- Multer setup= store uploads in public/images
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'public/images')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});
const upload = multer({ storage });

//–– Serve static
app.use('/images', express.static(path.join(__dirname, 'public/images')));

app.use(express.static('public'));




//.......................................................session set up
app.use(session({
  secret: '12345678', // use a strong secret in production
  resave: false,
  saveUninitialized: false,
    cookie: {
    maxAge: 1000 * 60 * 60  // 1 hour
  }
}));




import mongoose from "mongoose";//---------------------------connection of mongoDB
import { log } from 'console'

mongoose.connect('mongodb://localhost:27017/project', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
  });

const itemsSchema = new mongoose.Schema({//...............for product iconssssssss
  name: String,
  icon: String
})

const Data = mongoose.model("treading items", itemsSchema)//...............for product iconssssssss


// const upSchema = new mongoose.Schema({
//   name: String,
//   email: {
//     type: String,
//     unique: true, // this ensures email is unique
//     required: true
//   },
//   phone: Number,
//   password: String,
// })

// const register = mongoose.model('register', upSchema)

const registerSchema = new mongoose.Schema({//.................for pssworddssss
  name: String,
  email: {
    type: String,
    unique: true, // this ensures email is unique
    required: true
  },
  phone: Number,
  password: String,
})
const adding = mongoose.model('userdata', registerSchema)//......................for passwords

const imageaddSchema=new mongoose.Schema({//.......................for product addingg
  name:String,
  category:String,
  price:String,
  color:String,
  description:String,
  image:String

})
const adminadd= mongoose.model('ITEMS',imageaddSchema)

const cartaddSchema=new mongoose.Schema({
  cartowner: String,
  name:String,
  category:String,
  price:String,
  color:String,
  description:String,
  image:String

})
const cart= mongoose.model('cart',cartaddSchema)

app.get('/', (req, res) => {
  res.render('signin')
})
app.get("/main", async (req, res) => {
let loginUser = req.session.find
  console.log('login user: ', loginUser)
  let itemsdata = await Data.find()
   let product = await adminadd.find()
// console.log(product);



  res.render('mainpage', { items: itemsdata,userLogin: loginUser,product:product , isAdmin: req.session.find?.email === 'Admin@123'})

})

app.get('/product',async (req, res) => {
  let loginUser = req.session.find
  let data= await adminadd.find()
  res.render('product',{product:data,userLogin: loginUser})

})

app.get('/signin', async (req, res) => {
  res.render('signin')
})
app.post('/signin', async (req, res) => {
  const { email, password } = req.body;
  console.log(req.body);
  let find = await adding.findOne({ email: email })
console.log(find);


  if (!find) {
    console.log('No user found with that email');
    return res.redirect('/signin'); // or render error message
  }

  const match = await bcrypt.compare(password, find.password);
  console.log("match:",match);
  
  if (match) {
    req.session.find = { id: find._id, name: find.name, email: find.email, }
    console.log("session:", req.session.find)
    res.redirect('/main')
  } else {
  return res.render('signin', { error: 'Password is incorrect' });
  }

}
)
app.get('/Adminprofile', (req, res) => {
  res.render('Adminprofile')
})
app.get('/register', (req, res) => {
  res.render('register')
})
app.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  const hashed = await bcrypt.hash(password, 10)

  console.log("Form submitted", req.body);
  try {
    const data = await adding.insertOne({ name: name, email: email, phone: phone, password: hashed })
    console.log(data);
    res.redirect('/signin')
  } catch {
    res.send('the given email is taken')
  }


});

 
app.post('/add-product', upload.single('image'),async(req,res)=>{
  const {name,price,color,category,description} =req.body;

  try{
    // let email=req.session.find.email;
   if (!req.file) {
  return res.status(400).send("Image is required");
}
const imageName = req.file.filename;

    console.log("Received data:", {
      name, category, price, color, description, image: imageName
    });


      await adminadd.insertOne({name:name,category:category,price:price,color:color,description:description,image:imageName})
    res.redirect('/main')
    console.log('image added success fully');
    
  }catch (error) {
    console.log('Upload error:', error); // ✅ use 'error', not 'err'
    res.status(500).send('Internal server error');
  }
})

app.get('/contact',async(req,res)=>{
  res.render('contact')
})

app.get('/about',async(req,res)=>{
  res.render('about')
})

app.get('/cart', async (req, res) => {
  // Check if user is logged in
  if (!req.session.find || !req.session.find.name) {
    return res.redirect('/signin'); // Redirect to login if not authenticated
  }
  
  let user = req.session.find.name;
  let data = await cart.find({ cartowner: user });
  console.log(data);
  
  // Calculate totals
  let total = 0;
  let totalafter_discount = 0;
  
  if (data.length > 0) {
    total = data.reduce((sum, item) => sum + parseFloat(item.price || 0), 0);
    totalafter_discount = Math.max(total - 200, 0); // Apply discount
  }
  
  res.render('cart', { 
    cart: data, 
    total: total.toFixed(2), 
    totalafter_discount: totalafter_discount.toFixed(2)
  });
});

// Remove item from cart route - using existing schema
app.delete('/cart/remove/:id', async (req, res) => {
  // Check if user is logged in
  if (!req.session.find || !req.session.find.name) {
    return res.status(401).json({ success: false, message: 'Please login first' });
  }
  
  const cartItemId = req.params.id;
  const user = req.session.find.name;
  
  console.log("Removing cart item:", cartItemId, "for user:", user);
  
  try {
    const result = await cart.deleteOne({
      cartowner: user,
      _id: new mongoose.Types.ObjectId(cartItemId)
    });
    
    console.log("Delete result:", result);
    
    if (result.deletedCount === 1) {
      res.json({ success: true, message: 'Item removed from cart' });
    } else {
      res.status(404).json({ success: false, message: 'Item not found in cart' });
    }
  } catch (error) {
    console.log('Remove error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

app.post('/cart/:id',async(req,res)=>{
  const id=req.params;
  const {name,price,description,image} =req.body;
  const user =req.session.find.name
  console.log("req.body:",req.body);
  
  console.log("sessin user:", user)
  try{
  await cart.insertOne({cartowner:user,name:name,price:price,description:description,image:image})
  
  res.redirect('/main')
console.log('cart added success fully')
  }catch (error) {
    console.log('Upload error:', error); // ✅ use 'error', not 'err'
    res.status(500).send('Internal server error');
  }
})
app.post('/Search',async(req,res)=>{
  const {Search}=req.body
  let loginUser = req.session.find
  // console.log(Search);
  try{
   let data= await adminadd.find({category:{$regex:Search,$options:"i"}})
    console.log('the search is completed:',data)
    res.render('search',{product:data,userLogin: loginUser})
  }catch{
    console.log("search is not completed");
  }

})
app.get('/item/:name',async(req,res)=>{
  let name=req.params.name
let loginUser=req.session.find
console.log("name:",name);

  try{
  let data=await adminadd.find({category:name})
  console.log(data)
 res.render('search',{product:data,userLogin: loginUser})
  }catch{
    console.log('search is not available')
  }




})







app.listen(5000, () => {
  console.log('the server is running on 5000 portal')
})




