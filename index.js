const { MongoClient, ServerApiVersion } = require('mongodb');
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const port = process.env.PORT || 2000;
const stripe = require('stripe')(process.env.STRIPE_SECRATE);
const crypto = require('crypto');

const app = express();

app.use(cors());
app.use(express.json());

const verifyFBToken = async (req, res, next) => {
    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).send({ message: "Unathorize access" })
    }

    try {
        const idToken = token.split(' ')[1]
        const decoded = await admin.auth().verifyIdToken(idToken)
        console.log("decoded info", decoded)
        req.decoded_email = decoded.email;
        next();
    }
    catch (error) {
        return res.status(401).send({ message: "Unathorize access" })
    }
}

const admin = require("firebase-admin");
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.zwzwq5a.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();
        // Send a ping to confirm a successful connection
        const database = client.db("assignment11");
        const userCollection = database.collection("users");
        const donationColections = database.collection("donation");

        app.post('/users', async (req, res) => {
            const userInfo = req.body;
            userInfo.role = 'donor';
            userInfo.status = 'active';
            userInfo.createdAt = new Date();
            const result = await userCollection.insertOne(userInfo);
            res.send(result);
        })

        app.get('/users', async (req, res) => {
            const result = await userCollection.find().toArray();
            res.status(200).send(result)
        })


        app.get('/users/role/:email', async (req, res) => {
            const { email } = req.params;
            const query = { email: email };
            const result = await userCollection.findOne(query);
            res.send(result);
        })

        app.patch('/update/user/status', async (req, res) => {
            const { email, status } = req.query;
            const query = { email: email };

            const updateStatus = {
                $set: {
                    status: status
                }
            }
            const result = await userCollection.updateOne(query, updateStatus)
            res.send(result)
        })

        app.post('/donations', async (req, res) => {
            const data = req.body;
            data.createdAt = new Date();
            data.status = data.status
            const result = await donationColections.insertOne(data)
            res.send(result)
        })


    app.get('/my-request/:email', async (req, res) => {
    const email = req.params.email;
    const size = Number(req.query.size)
    const page = Number(req.query.page)
    const query = { requesterEmail: email }
    const result = await donationColections
        .find(query) 
        .limit(size)
        .skip(size*page)
        .toArray();
        const totalRequest = await donationColections.countDocuments(query);
    res.send({request:result, totalRequest});
});






        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Server is running');
});

app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
});