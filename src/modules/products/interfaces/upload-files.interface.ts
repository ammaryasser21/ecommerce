export interface uploadProductFilesDto{

    image:Express.Multer.File

    gallery?:Express.Multer.File[]
}