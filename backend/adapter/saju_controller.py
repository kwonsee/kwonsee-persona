from fastapi import APIRouter

router = APIRouter(prefix="/saju")


@router.get("")
def saju():
    return{"messeag":"Success"}