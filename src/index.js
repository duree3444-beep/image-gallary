import express, { json } from "express";
import multer from "multer";
import { put, del } from "@vercel/blob";
import { connectDB } from "./db.js";
import Image from "./models/image.js";

await connectDB();

const app = express();

//정적 파일(html/scc/js)
app.use("/", express.static("./public"));

const upload =  multer({
  storage: multer.memoryStorage(),
  limits: {fileSize:10*1024*1024},//10MB
});

const port = process.env.PORT;

app.post("/api/upload", upload.single("image"), async(req, res)=>{
  try{
    if(!req.file){
      return res.status(400).json({error: "파일 없음"});
    }
    const file = req.file;

    // Vercel Blob에 업로드
    const blob = await put(`uploads/${Date.now()}-${file.originalname}`, file.buffer, {
      access: "public",
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    // MongoDB에 메타데이터 저장
    const imageDoc = await Image.create({
      url: blob.url,
      originalName: file.originalname,
      size: file.size,
    });

    res.status(201).json(imageDoc);
  }catch(err){
    console.log(err);
    res.status(500).json({error : "업로드 실패"});
  }
});

app.get("/api/images", async (req, res)=>{
  try{
    const images = await Image.find().sort({createdAt:-1}).lean();
    res.json(images);
  }catch(err){
    console.error(err);
    res.status(500),json({error : "이미지 불러오기 실패"});
  }
});

app.delete("/api/images/:id", async (req, res)=>{
  try{
      const { id } =req.params;

      //MongoDB에서 이미지 찾기
      const image = await Image.findById(id);
      if(!image){
        return res.status(404).json({error : "이미지 없음"})
      }

      //Vercel Blob에서 파일 삭제
      await del(image.url, {
        token : process.env.BLOB_READ_WRITE_TOKEN,
      });

      //MongoDB에서 문서 삭제
      await Image.findByIdAndDelete(id);

      res.json({message : "이미지 삭제 완료"})
  }catch(err){
    console.error(err);
    res.status(500).json({error : "이미지 삭제 실패"})
  }
})

app.listen(port, () => {
  console.log(`Server running on port: ${port}`);
});
